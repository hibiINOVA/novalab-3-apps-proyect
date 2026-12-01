import 'package:flutter/material.dart';

/// Tokens de diseño NOVALAB — estética Cyberpunk Industrial / Hardware Lab.
///
/// Paleta obligatoria del sistema operativo de taller:
///  --bg-void      #05080F  fondo base (negro abismo azulado)
///  --bg-surface   #0B1120  superficie de tarjetas y paneles
///  --bg-elevated  #111A2E  modales, inputs activos, filas seleccionadas
///  --border-dim   #1E293B  bordes estructurales 1px en reposo
///  --border-glow  #00FF87  borde activo, foco, contenedores destacados
///  --neon-mint    #00FF87  acento primario: acción activa / printing OK
///  --neon-cyan    #00E5FF  acento secundario: enlaces técnicos / queued
///  --neon-amber   #FFB800  advertencias
///  --neon-crimson #FF2A5F  errores / cancelado
abstract final class DesignTokens {
  // ─── Paleta cyberpunk industrial ────────────────────────────────────────
  static const Color bgVoid = Color(0xFF05080F);
  static const Color bgSurface = Color(0xFF0B1120);
  static const Color bgElevated = Color(0xFF111A2E);
  static const Color borderDim = Color(0xFF1E293B);
  static const Color borderGlow = Color(0xFF00FF87);

  static const Color neonMint = Color(0xFF00FF87);
  static const Color neonCyan = Color(0xFF00E5FF);
  static const Color neonAmber = Color(0xFFFFB800);
  static const Color neonCrimson = Color(0xFFFF2A5F);

  static const Color textPrimary = Color(0xFFF1F5F9);
  static const Color textMuted = Color(0xFF64748B);

  // ─── Retrocompatibilidad con nombres antiguos usados en la app ───────────
  static const Color midnightBlue = bgSurface;
  static const Color neonGreen = neonMint;
  static const Color white = Color(0xFFFFFFFF);

  static const Color navySurface = bgSurface;
  static const Color navyCard = bgElevated;
  static const Color navyBorder = borderDim;

  static const Color ecoGreenDim = Color(0xFF003D22);
  static const Color ecoGreenSecondary = Color(0xFF00CC6A);
  static const Color ecoGreenLight = Color(0xFFE8FFF5);

  static const Color surface = Color(0xFFF4F6FB);
  static const Color danger = neonCrimson;
  static const Color warning = neonAmber;

  // ─── Espaciados ─────────────────────────────────────────────────────────
  static const double spaceXs = 4;
  static const double spaceSm = 8;
  static const double spaceMd = 16;
  static const double spaceLg = 24;
  static const double spaceXl = 32;

  // ─── Radios técnicos (esquinas afiladas, no burbujas) ───────────────────
  static const double radiusSm = 3;
  static const double radiusMd = 3;
  static const double radiusLg = 3;

  // ─── Materiales eco-friendly (rPET) ─────────────────────────────────────
  static const Set<String> ecoMaterials = <String>{
    'rPET',
    'RPET',
    'PETG',
    'PLA',
    'rPLA',
  };
}

Color colorFromHex(String? hex, {Color fallback = DesignTokens.bgSurface}) {
  if (hex == null) return fallback;
  final cleaned = hex.replaceFirst('#', '').trim();
  final value = int.tryParse(cleaned, radix: 16);
  if (value == null) return fallback;
  if (cleaned.length == 6) {
    return Color(0xFF000000 | value);
  }
  if (cleaned.length == 8) {
    return Color(value);
  }
  return fallback;
}
