import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:novalab_api/novalab_api.dart';

import '../../../core/i18n/app_strings.dart';
import '../../../core/realtime/realtime_client.dart';
import '../../../core/realtime/realtime_providers.dart';
import '../../../core/theme/design_tokens.dart';
import '../printers_providers.dart';
import 'printer_card.dart';
import 'printer_form_dialog.dart';
import 'printer_state_view.dart';

/// Tablero de impresoras (P-02).
///
/// Una tarjeta por impresora, con actualización en vivo. El estado se refresca
/// al recibir eventos del canal `/ws`; una impresora sin conexión se aísla.
/// Incluye buscador en tiempo real y filtros rápidos de estado que se aplican
/// sobre el grid de tarjetas sin perder la sincronización WebSocket.
class PrintersTab extends ConsumerWidget {
  const PrintersTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final printersAsync = ref.watch(printersProvider);
    final filter = ref.watch(printersFilterProvider);

    return Column(
      children: <Widget>[
        _LiveBar(),
        const _PrinterSearchBar(),
        const _StatusFilterChips(),
        Expanded(
          child: printersAsync.when(
            data: (list) {
              final filtered = _filter(list, filter);
              if (filtered.isEmpty) {
                final emptyText =
                    filter.query.trim().isEmpty && filter.status == null
                    ? AppStrings.printersEmpty
                    : AppStrings.printersNotFound;
                return _CenteredMessage(
                  text: emptyText,
                  icon: Icons.print_disabled_outlined,
                  onClear:
                      filter.query.trim().isNotEmpty || filter.status != null
                      ? () => ref.read(printersFilterProvider.notifier).clear()
                      : null,
                );
              }
              return _PrintersGrid(printers: filtered);
            },
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (error, _) => _ErrorState(
              onRetry: () => ref.read(printersProvider.notifier).refresh(),
            ),
          ),
        ),
      ],
    );
  }

  /// Filtra la lista de impresoras por el texto de búsqueda y el estado.
  ///
  /// Coincidencia parcial e insensible a mayúsculas sobre nombre, modelo,
  /// etiqueta de estado, material/color del filamento cargado y folio/cliente
  /// del pedido asignado.
  static List<Printer> _filter(List<Printer> printers, PrintersFilter filter) {
    final q = filter.query.trim().toLowerCase();
    final status = filter.status;
    return printers.where((p) {
      if (status != null && p.state != status) return false;
      if (q.isEmpty) return true;
      final spool = p.loadedSpool;
      final order = p.currentOrder;
      final haystack = <String>[
        p.name,
        p.model ?? '',
        PrinterStateView.of(p.state).label,
        if (spool != null) ...<String>[spool.material, spool.color],
        if (order != null) ...<String>[order.folio, order.customerName],
      ];
      return haystack.any((field) => field.toLowerCase().contains(q));
    }).toList();
  }
}

class _LiveBar extends ConsumerWidget {
  const _LiveBar({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final status = ref.watch(realtimeStatusProvider);
    final (label, color) = switch (status) {
      RealtimeStatus.connected => (
        AppStrings.printerLive,
        DesignTokens.neonGreen,
      ),
      RealtimeStatus.connecting => (
        AppStrings.printerConnecting,
        DesignTokens.warning,
      ),
      RealtimeStatus.disconnected => (
        AppStrings.printerNoConnection,
        DesignTokens.danger,
      ),
    };

    return Padding(
      padding: const EdgeInsets.fromLTRB(
        DesignTokens.spaceMd,
        DesignTokens.spaceMd,
        DesignTokens.spaceMd,
        0,
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final isMobile = constraints.maxWidth < 600;
          final title = Text(
            AppStrings.printersTitle,
            overflow: isMobile ? null : TextOverflow.ellipsis,
            style: Theme.of(context)
                .textTheme
                .titleLarge
                ?.copyWith(fontWeight: FontWeight.w700),
          );
          final actions = <Widget>[
            FilledButton.tonalIcon(
              onPressed: () => PrinterFormDialog.show(context),
              icon: const Icon(Icons.add, size: 18),
              label: const Text(AppStrings.printerAdd),
            ),
            const Spacer(),
            Container(
              width: 10,
              height: 10,
              decoration: BoxDecoration(color: color, shape: BoxShape.circle),
            ),
            const SizedBox(width: DesignTokens.spaceXs),
            Text(label, style: Theme.of(context).textTheme.bodySmall),
          ];
          if (isMobile) {
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: <Widget>[
                title,
                const SizedBox(height: DesignTokens.spaceSm),
                Wrap(
                  spacing: DesignTokens.spaceSm,
                  runSpacing: DesignTokens.spaceSm,
                  children: actions,
                ),
              ],
            );
          }
          return Row(
            children: <Widget>[
              Expanded(child: title),
              const SizedBox(width: DesignTokens.spaceMd),
              ...actions,
            ],
          );
        },
      ),
    );
  }
}

/// Barra de búsqueda de impresoras en tiempo real (estilo HUD; el estado vive
/// en [printersFilterProvider]).
class _PrinterSearchBar extends ConsumerWidget {
  const _PrinterSearchBar();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final filter = ref.watch(printersFilterProvider);
    final query = filter.query;

    return Padding(
      padding: const EdgeInsets.fromLTRB(
        DesignTokens.spaceMd,
        DesignTokens.spaceMd,
        DesignTokens.spaceMd,
        0,
      ),
      child: TextField(
        onChanged: (value) =>
            ref.read(printersFilterProvider.notifier).setQuery(value),
        style: const TextStyle(color: DesignTokens.white, fontSize: 14),
        cursorColor: DesignTokens.neonGreen,
        decoration: InputDecoration(
          filled: true,
          fillColor: DesignTokens.bgElevated,
          labelText: AppStrings.printersSearchLabel,
          hintText: AppStrings.printersSearchHint,
          labelStyle: const TextStyle(
            color: DesignTokens.textMuted,
            fontSize: 12,
          ),
          hintStyle: const TextStyle(color: Color(0xFF546E7A), fontSize: 12),
          prefixIcon: const Icon(Icons.search, color: DesignTokens.textMuted),
          suffixIcon: query.isNotEmpty
              ? IconButton(
                  icon: const Icon(
                    Icons.close,
                    color: DesignTokens.textMuted,
                    size: 20,
                  ),
                  onPressed: () =>
                      ref.read(printersFilterProvider.notifier).clearQuery(),
                  tooltip: AppStrings.printersSearchClear,
                )
              : null,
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
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 12,
            vertical: 14,
          ),
        ),
      ),
    );
  }
}

/// Chips rápidos de filtro por estado de impresora (estilo HUD).
class _StatusFilterChips extends ConsumerWidget {
  const _StatusFilterChips();

  static const _options = <(String label, PrinterState? status, IconData icon)>[
    (AppStrings.printersFilterAll, null, Icons.list_outlined),
    (AppStrings.printerStateIdle, PrinterState.idle, Icons.power_outlined),
    (
      AppStrings.printerStatePrinting,
      PrinterState.printing,
      Icons.print_outlined,
    ),
    (AppStrings.printerStateError, PrinterState.error, Icons.error_outline),
    (
      AppStrings.printerStateOffline,
      PrinterState.offline,
      Icons.signal_wifi_off_outlined,
    ),
  ];

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final filter = ref.watch(printersFilterProvider);
    final notifier = ref.read(printersFilterProvider.notifier);

    return Padding(
      padding: const EdgeInsets.fromLTRB(
        DesignTokens.spaceMd,
        DesignTokens.spaceSm,
        DesignTokens.spaceMd,
        DesignTokens.spaceMd,
      ),
      child: Wrap(
        spacing: DesignTokens.spaceXs,
        runSpacing: DesignTokens.spaceXs,
        children: <Widget>[
          for (final (label, status, icon) in _options)
            _FilterChip(
              label: label,
              selected: filter.status == status,
              onSelected: (_) => notifier.setStatus(status),
              icon: icon,
            ),
        ],
      ),
    );
  }
}

/// Chip individual de filtro de estado con estética HUD.
class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.selected,
    required this.onSelected,
    required this.icon,
  });

  final String label;
  final bool selected;
  final ValueChanged<bool> onSelected;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => onSelected(!selected),
      child: Container(
        padding: const EdgeInsets.symmetric(
          horizontal: DesignTokens.spaceSm,
          vertical: DesignTokens.spaceXs,
        ),
        decoration: BoxDecoration(
          color: selected
              ? DesignTokens.neonGreen.withValues(alpha: 0.15)
              : DesignTokens.bgElevated,
          border: Border.all(
            color: selected ? DesignTokens.borderGlow : DesignTokens.borderDim,
            width: 1,
          ),
          borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Icon(
              icon,
              size: 16,
              color: selected
                  ? DesignTokens.borderGlow
                  : DesignTokens.textMuted,
            ),
            const SizedBox(width: DesignTokens.spaceXs),
            Text(
              label,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: selected
                    ? DesignTokens.borderGlow
                    : DesignTokens.textMuted,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _CenteredMessage extends StatelessWidget {
  const _CenteredMessage({
    required this.text,
    required this.icon,
    this.onClear,
  });

  final String text;
  final IconData icon;
  final VoidCallback? onClear;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(
            icon,
            size: 40,
            color: Theme.of(context).colorScheme.onSurfaceVariant,
          ),
          const SizedBox(height: DesignTokens.spaceSm),
          Text(text, style: Theme.of(context).textTheme.bodyMedium),
          if (onClear != null) ...<Widget>[
            const SizedBox(height: DesignTokens.spaceMd),
            FilledButton.tonalIcon(
              onPressed: onClear,
              icon: const Icon(Icons.clear_all, size: 18),
              label: const Text(AppStrings.printersSearchClear),
            ),
          ],
        ],
      ),
    );
  }
}

class _ErrorState extends StatelessWidget {
  const _ErrorState({required this.onRetry});

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          const Icon(Icons.error_outline, size: 40, color: DesignTokens.danger),
          const SizedBox(height: DesignTokens.spaceSm),
          Text(
            AppStrings.printersLoadError,
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: DesignTokens.spaceMd),
          FilledButton(onPressed: onRetry, child: const Text(AppStrings.retry)),
        ],
      ),
    );
  }
}

class _PrintersGrid extends StatelessWidget {
  const _PrintersGrid({required this.printers});

  final List<Printer> printers;

  @override
  Widget build(BuildContext context) {
    const spacing = DesignTokens.spaceMd;
    const maxExtent = 440.0;

    return LayoutBuilder(
      builder: (context, constraints) {
        final columns = (constraints.maxWidth / maxExtent).floor().clamp(1, 4);
        final cardWidth =
            (constraints.maxWidth - spacing * (columns - 1)) / columns;
        return SingleChildScrollView(
          padding: const EdgeInsets.all(spacing),
          child: Wrap(
            spacing: spacing,
            runSpacing: spacing,
            children: <Widget>[
              for (final printer in printers)
                SizedBox(
                  width: cardWidth,
                  child: PrinterCard(printer: printer),
                ),
            ],
          ),
        );
      },
    );
  }
}
