"""Adapter Moonraker / Klipper (BE-01..BE-06).

Moonraker expone la API de Klipper mediante endpoints como:
  GET /printer/info           → estado general, versión, hostname
  GET /printer/objects/query   → objetos heater_bed, extruder, print_stats,
                                 display_status (temperaturas, progreso, job)

Este adapter devuelve las mismas estructuras que el adapter OctoPrint para
reutilizar `map_state`, `parse_job` y `parse_temps` sin tocar el poller ni
los routers más allá de seleccionar el adapter correcto.

Moonraker no exige API Key para clientes de confianza (trusted_clients),
por lo que `api_key` se ignora si se omite.
"""

from typing import Any

import httpx

from app.services.adapters import AdapterError

DEFAULT_TIMEOUT = 5.0

# Mensaje humano usado cuando Moonraker/Klipper responde pero el MCU de la
# impresora está apagado o desconectado (p. ej. "mcu 'mcu': Unable to connect").
MCU_DISCONNECTED_DETAIL = (
    "Conectado a Klipper · MCU desconectada (impresora apagada)"
)


def mcu_status_detail(state_message: str | None) -> str | None:
    """Traduce el `state_message` de Klipper a un mensaje humano legible.

    Devuelve None cuando no hay evidencia de que el MCU esté desconectado.
    """
    if not state_message:
        return None
    msg = str(state_message).lower()
    if "unable to connect" in msg or "mcu" in msg:
        return MCU_DISCONNECTED_DETAIL
    return None


class MoonrakerError(AdapterError):
    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.status_code = status_code


class MoonrakerAdapter:
    def __init__(self, base_url: str, api_key: str | None = None,
                 timeout: float = DEFAULT_TIMEOUT):
        if not base_url:
            raise MoonrakerError("URL de Moonraker vacía.")
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.timeout = timeout

    def _headers(self) -> dict[str, str]:
        headers: dict[str, str] = {}
        if self.api_key:
            headers["X-Api-Key"] = self.api_key
        return headers

    def _get(self, path: str) -> dict[str, Any]:
        url = f"{self.base_url}{path}"
        try:
            resp = httpx.get(url, headers=self._headers(),
                             timeout=self.timeout)
        except httpx.HTTPError as exc:
            raise MoonrakerError(
                f"No se pudo contactar a Moonraker: {exc}") from exc
        if resp.status_code in (401, 403):
            raise MoonrakerError(
                "Acceso rechazado por Moonraker (ver trusted_clients / API key).",
                status_code=resp.status_code)
        if resp.status_code != 200:
            raise MoonrakerError(
                f"Moonraker respondió HTTP {resp.status_code}.",
                status_code=resp.status_code)
        try:
            return resp.json()
        except ValueError as exc:
            raise MoonrakerError("Respuesta no-JSON de Moonraker.") from exc

    def test_connection(self) -> dict[str, Any]:
        """BE-01: `GET /printer/info`; valida que sea Moonraker/Klipper."""
        data = self._get("/printer/info")
        if not isinstance(data, dict) or "result" not in data:
            raise MoonrakerError(
                "URL no corresponde a Moonraker / Klipper.")
        return data

    def _objects(self, *names: str) -> dict[str, Any]:
        """Consulta objetos de Klipper mediante /printer/objects/query."""
        query = "&".join(names)
        return self._get(f"/printer/objects/query?{query}")

    def _derive_printer_info(self, objects: dict[str, Any],
                             info: dict[str, Any]) -> dict[str, Any]:
        """Construye un `printer_info` compatible con OctoPrint."""
        status = objects.get("status", {})
        print_stats = status.get("print_stats") or {}
        display = status.get("display_status") or {}
        heater_bed = status.get("heater_bed") or {}
        extruder = status.get("extruder") or {}

        state_text = (print_stats.get("state") or "standby").lower()
        flags: dict[str, Any] = {}
        # Un error de MCU/Klipper se refleja en print_stats.state == "error"
        # o en un mensaje de display_status.
        if state_text == "error" or (display.get("message")
                                      and "error" in str(display.get("message")).lower()):
            flags["error"] = True
        if state_text == "error" or state_text == "shutdown":
            flags["closedOrError"] = True

        # state_message de Klipper (/printer/info) trae el detalle del MCU,
        # p. ej. "mcu 'mcu': Unable to connect".
        state_message = str(info.get("state_message") or "")
        status_detail = mcu_status_detail(state_message)

        temps = {
            "tool0": {
                "actual": extruder.get("temperature"),
                "target": extruder.get("target"),
            },
            "bed": {
                "actual": heater_bed.get("temperature"),
                "target": heater_bed.get("target"),
            },
        }

        return {
            "state": {
                "text": state_text,
                "flags": flags,
            },
            "temperature": temps,
            "_source": "moonraker",
            "_hostname": info.get("hostname"),
            "_software_version": info.get("software_version"),
            "_state_message": state_message or None,
            "_status_detail": status_detail,
        }

    def _derive_job_info(self, objects: dict[str, Any]) -> dict[str, Any]:
        """Construye un `job_info` compatible con OctoPrint."""
        print_stats = objects.get("status", {}).get("print_stats") or {}
        state = (print_stats.get("state") or "standby").lower()
        total = print_stats.get("total_duration") or 0
        printed = print_stats.get("print_duration") or 0
        completion = None
        time_left = None
        if total and total > 0:
            completion = round((printed / total) * 100, 1)
            time_left = int(total - printed)
        return {
            "state": state,
            "progress": {
                "completion": completion,
                "printTimeLeft": time_left,
            },
            "file": {
                "name": print_stats.get("filename") or None,
            },
        }

    def get_printer(self) -> dict[str, Any]:
        """BE-03: estado del printer (temps actuales/objetivo, flags)."""
        info = self._get("/printer/info")
        result = info.get("result") or {}
        objects = self._objects("heater_bed", "extruder",
                                "print_stats", "display_status")
        return self._derive_printer_info(objects, result)

    def get_job(self) -> dict[str, Any]:
        """BE-02/03: job activo (state, progress, printTimeLeft, filename)."""
        objects = self._objects("print_stats")
        return self._derive_job_info(objects)
