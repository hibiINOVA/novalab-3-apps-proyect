import 'package:flutter/material.dart';
import 'package:novalab_api/novalab_api.dart';

import 'design_tokens.dart';

/// Tema Cyberpunk Industrial / Hardware Lab de NOVALAB.
///
/// Superficies oscuras profundas, bordes nítidos de 1px, sin sombras difusas,
/// acentos neón solo para estados activos y CTAs primarios. Tipografía técnica
/// (monoespaciada para datos, Space Grotesk para títulos) aplicada a través
/// de los textTheme.
abstract final class AppTheme {
  static ThemeData fromBranding(Branding branding) {
    final primary = colorFromHex(
      branding.accentColor,
      fallback: DesignTokens.neonMint,
    );
    final background = colorFromHex(
      branding.primaryColor,
      fallback: DesignTokens.bgVoid,
    );
    final surface = colorFromHex(
      branding.backgroundColor ?? '#0B1120',
      fallback: DesignTokens.bgSurface,
    );

    final scheme = ColorScheme(
      brightness: Brightness.dark,
      primary: primary,
      onPrimary: DesignTokens.bgVoid,
      primaryContainer: DesignTokens.bgElevated,
      onPrimaryContainer: DesignTokens.neonMint,
      secondary: DesignTokens.neonCyan,
      onSecondary: DesignTokens.bgVoid,
      secondaryContainer: DesignTokens.bgElevated,
      onSecondaryContainer: DesignTokens.neonCyan,
      tertiary: const Color(0xFFB0BEC5),
      onTertiary: DesignTokens.bgVoid,
      tertiaryContainer: DesignTokens.bgElevated,
      onTertiaryContainer: DesignTokens.white,
      error: DesignTokens.neonCrimson,
      onError: DesignTokens.bgVoid,
      errorContainer: const Color(0xFF5C1A1C),
      onErrorContainer: const Color(0xFFFFB3B5),
      surface: surface,
      onSurface: DesignTokens.textPrimary,
      surfaceContainerHighest: DesignTokens.bgElevated,
      surfaceContainerHigh: DesignTokens.bgElevated,
      surfaceContainer: DesignTokens.bgSurface,
      surfaceContainerLow: background,
      surfaceContainerLowest: background,
      onSurfaceVariant: const Color(0xFF90A4AE),
      outline: DesignTokens.borderDim,
      outlineVariant: DesignTokens.borderDim,
      inverseSurface: DesignTokens.white,
      onInverseSurface: DesignTokens.bgVoid,
      inversePrimary: DesignTokens.neonCyan,
      shadow: Colors.transparent,
      scrim: Colors.black54,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: scheme,
      scaffoldBackgroundColor: background,
      cardColor: surface,

      // ── AppBar ───────────────────────────────────────────────────────────
      appBarTheme: AppBarTheme(
        backgroundColor: background,
        foregroundColor: DesignTokens.textPrimary,
        surfaceTintColor: Colors.transparent,
        shadowColor: Colors.transparent,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: const TextStyle(
          color: DesignTokens.textPrimary,
          fontWeight: FontWeight.w700,
          fontSize: 18,
          letterSpacing: 0.04,
        ),
        iconTheme: const IconThemeData(color: DesignTokens.neonMint),
        actionsIconTheme: const IconThemeData(color: DesignTokens.neonMint),
      ),

      // ── Tarjetas: borde 1px, esquinas afiladas, sin sombra ───────────────
      cardTheme: CardThemeData(
        color: surface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        clipBehavior: Clip.antiAlias,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
          side: const BorderSide(color: DesignTokens.borderDim, width: 1),
        ),
      ),

      // ── Botones primarios: borde neón, fondo surface, texto neón ─────────
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: surface,
          foregroundColor: DesignTokens.neonMint,
          minimumSize: const Size(0, 44),
          textStyle: const TextStyle(
            fontWeight: FontWeight.w700,
            fontSize: 14,
            letterSpacing: 0.04,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
            side: const BorderSide(color: DesignTokens.borderGlow, width: 1),
          ),
        ),
      ),

      // ── Botones elevados: superficie oscura, sin blanco por defecto ────────
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: DesignTokens.bgElevated,
          foregroundColor: DesignTokens.textPrimary,
          minimumSize: const Size(0, 44),
          textStyle: const TextStyle(
            fontWeight: FontWeight.w700,
            fontSize: 14,
            letterSpacing: 0.04,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
            side: const BorderSide(color: DesignTokens.borderDim, width: 1),
          ),
        ),
      ),

      // ── Botones de texto ─────────────────────────────────────────────────
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: DesignTokens.neonMint,
        ),
      ),

      // ── Botones de contorno ──────────────────────────────────────────────
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: DesignTokens.neonMint,
          side: const BorderSide(color: DesignTokens.borderGlow, width: 1),
          minimumSize: const Size(0, 44),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
          ),
        ),
      ),

      // ── Inputs: borde afilado, fondo elevado ─────────────────────────────
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: DesignTokens.bgElevated,
        labelStyle: const TextStyle(
          color: DesignTokens.textMuted,
          fontSize: 12,
          letterSpacing: 0.12,
        ),
        hintStyle: const TextStyle(
          color: Color(0xFF546E7A),
          fontSize: 12,
        ),
        prefixIconColor: DesignTokens.textMuted,
        suffixIconColor: DesignTokens.textMuted,
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
          borderSide: const BorderSide(
            color: DesignTokens.borderDim,
            width: 1,
          ),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
          borderSide: const BorderSide(
            color: DesignTokens.borderGlow,
            width: 2,
          ),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
          borderSide: const BorderSide(
            color: DesignTokens.neonCrimson,
            width: 1,
          ),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
          borderSide: const BorderSide(
            color: DesignTokens.neonCrimson,
            width: 2,
          ),
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
        ),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 12,
          vertical: 14,
        ),
      ),

      // ── Menús desplegables (oscuro HUD, evita fondo blanco en selects) ───
      dropdownMenuTheme: DropdownMenuThemeData(
        containerColor: DesignTokens.bgElevated,
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: DesignTokens.bgElevated,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
            borderSide: const BorderSide(
              color: DesignTokens.borderDim,
              width: 1,
            ),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
            borderSide: const BorderSide(
              color: DesignTokens.borderGlow,
              width: 2,
            ),
          ),
        ),
        textStyle: const TextStyle(
          color: DesignTokens.textPrimary,
          fontSize: 14,
        ),
      ),

      // ── NavigationRail ───────────────────────────────────────────────────
      navigationRailTheme: const NavigationRailThemeData(
        backgroundColor: DesignTokens.bgSurface,
        selectedIconTheme: IconThemeData(color: DesignTokens.neonMint),
        unselectedIconTheme: IconThemeData(color: DesignTokens.textMuted),
        selectedLabelTextStyle: TextStyle(
          color: DesignTokens.neonMint,
          fontWeight: FontWeight.w700,
        ),
        unselectedLabelTextStyle: TextStyle(color: DesignTokens.textMuted),
        indicatorColor: Colors.transparent,
      ),

      // ── NavigationBar (móvil) ────────────────────────────────────────────
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: DesignTokens.bgSurface,
        indicatorColor: Colors.transparent,
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return const IconThemeData(color: DesignTokens.neonMint);
          }
          return const IconThemeData(color: DesignTokens.textMuted);
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return const TextStyle(
              color: DesignTokens.neonMint,
              fontWeight: FontWeight.w700,
              fontSize: 12,
            );
          }
          return const TextStyle(
            color: DesignTokens.textMuted,
            fontSize: 12,
          );
        }),
        surfaceTintColor: Colors.transparent,
        shadowColor: Colors.transparent,
        elevation: 0,
      ),

      // ── Divisor ──────────────────────────────────────────────────────────
      dividerTheme: const DividerThemeData(
        color: DesignTokens.borderDim,
        thickness: 1,
      ),

      // ── SnackBar ─────────────────────────────────────────────────────────
      snackBarTheme: SnackBarThemeData(
        backgroundColor: DesignTokens.bgElevated,
        contentTextStyle: const TextStyle(color: DesignTokens.textPrimary),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
          side: const BorderSide(color: DesignTokens.neonMint),
        ),
        behavior: SnackBarBehavior.floating,
        actionTextColor: DesignTokens.neonMint,
      ),

      // ── Dialog ───────────────────────────────────────────────────────────
      dialogTheme: DialogThemeData(
        backgroundColor: DesignTokens.bgElevated,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
          side: const BorderSide(color: DesignTokens.borderGlow, width: 1),
        ),
      ),

      // ── Chips ────────────────────────────────────────────────────────────
      chipTheme: ChipThemeData(
        backgroundColor: DesignTokens.bgElevated,
        selectedColor: DesignTokens.neonMint,
        labelStyle: const TextStyle(color: DesignTokens.textPrimary),
        side: const BorderSide(color: DesignTokens.borderDim),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
        ),
      ),

      // ── Tipografía técnica ──────────────────────────────────────────────
      textTheme: const TextTheme(
        headlineLarge: TextStyle(
          color: DesignTokens.textPrimary,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.04,
        ),
        headlineMedium: TextStyle(
          color: DesignTokens.textPrimary,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.04,
        ),
        headlineSmall: TextStyle(
          color: DesignTokens.textPrimary,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.04,
        ),
        titleLarge: TextStyle(
          color: DesignTokens.textPrimary,
          fontWeight: FontWeight.w600,
          letterSpacing: 0.04,
        ),
        titleMedium: TextStyle(
          color: DesignTokens.textPrimary,
          fontWeight: FontWeight.w600,
        ),
        titleSmall: TextStyle(color: DesignTokens.textPrimary),
        bodyLarge: TextStyle(color: DesignTokens.textPrimary),
        bodyMedium: TextStyle(color: Color(0xFFB0BEC5)),
        bodySmall: TextStyle(color: Color(0xFF90A4AE)),
        labelLarge: TextStyle(
          color: DesignTokens.neonMint,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.04,
        ),
        labelMedium: TextStyle(color: Color(0xFFB0BEC5)),
        labelSmall: TextStyle(color: Color(0xFF90A4AE)),
      ),

      // ── ProgressIndicator ───────────────────────────────────────────────
      progressIndicatorTheme: const ProgressIndicatorThemeData(
        color: DesignTokens.neonMint,
        linearTrackColor: DesignTokens.bgElevated,
      ),

      // ── IconButton ───────────────────────────────────────────────────────
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(
          foregroundColor: DesignTokens.neonMint,
        ),
      ),
    );
  }
}
