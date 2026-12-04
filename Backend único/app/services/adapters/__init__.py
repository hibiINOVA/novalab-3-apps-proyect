"""Adaptadores de impresora (BE-06).

Soporta OctoPrint y Klipper/Moonraker. `build_adapter` detecta
automáticamente el tipo consultando `/printer/info` (Moonraker) o
`/api/version` (OctoPrint), de modo que el backend no exija una API Key de
OctoPrint ni falle al usar una URL de Moonraker.
"""

from typing import Any


class AdapterError(Exception):
    """Error genérico de adaptador (OctoPrint o Moonraker).

    Tanto `OctoPrintError` como `MoonrakerError` heredan de ella, de modo
    que `except AdapterError` captura fallos de cualquier backend sin
    importar cuál se esté usando.
    """

    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.status_code = status_code


from app.services.adapters.moonraker import MoonrakerAdapter, MoonrakerError
from app.services.adapters.octoprint import OctoPrintAdapter, OctoPrintError

PrinterAdapter = Any  # OctoPrintAdapter | MoonrakerError


def build_adapter(base_url: str, api_key: str | None = None,
                  timeout: float = 5.0):
    """Crea el adapter adecuado (Moonraker u OctoPrint) según la URL.

    Detección: `GET /printer/info` responde con `result` → Moonraker;
    de lo contrario se asume OctoPrint y se devuelve `OctoPrintAdapter`.
    """
    if not base_url:
        raise AdapterError("URL de impresora vacía.")
    url = base_url.rstrip("/")
    try:
        import httpx
        resp = httpx.get(f"{url}/printer/info", timeout=timeout)
        if resp.status_code == 200:
            data = resp.json()
            if isinstance(data, dict) and "result" in data:
                return MoonrakerAdapter(url, api_key, timeout)
    except Exception:
        pass
    return OctoPrintAdapter(url, api_key, timeout)
