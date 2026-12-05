import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:novalab_api/novalab_api.dart';

import '../../../core/i18n/app_strings.dart';
import '../../../core/theme/design_tokens.dart';
import '../orders_providers.dart';
import 'customer_detail_dialog.dart';
import 'customer_form_dialog.dart';

/// Tab de clientes: listado, creación y detalle básico.
///
/// Multi-tenant: los clientes se filtran por la organización activa del
/// usuario JWT (el backend aplica el filtro automáticamente).
///
/// Se mantiene como `ConsumerWidget` const para no romper la firma usada por
/// pruebas y navegación; el estado del buscador vive en
/// [customerSearchQueryProvider].
class CustomersTab extends ConsumerWidget {
  const CustomersTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final customersAsync = ref.watch(customersListProvider);
    final query = ref.watch(customerSearchQueryProvider);

    return Column(
      children: <Widget>[
        Padding(
          padding: const EdgeInsets.fromLTRB(
            DesignTokens.spaceMd,
            DesignTokens.spaceMd,
            DesignTokens.spaceMd,
            0,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              LayoutBuilder(
                builder: (context, constraints) {
                  final isMobile = constraints.maxWidth < 600;
                  final title = Text(
                    AppStrings.customersTitle,
                    overflow: isMobile ? null : TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: DesignTokens.neonGreen,
                    ),
                  );
                  final addButton = FilledButton.tonalIcon(
                    onPressed: () async {
                      final customer = await CustomerFormDialog.show(context);
                      if (customer != null && context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text(AppStrings.customerCreated),
                          ),
                        );
                      }
                    },
                    icon: const Icon(Icons.person_add, size: 18),
                    label: const Text(AppStrings.customerAdd),
                  );
                  if (isMobile) {
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: <Widget>[
                        title,
                        const SizedBox(height: DesignTokens.spaceSm),
                        addButton,
                      ],
                    );
                  }
                  return Row(
                    children: <Widget>[
                      Expanded(child: title),
                      const SizedBox(width: DesignTokens.spaceMd),
                      addButton,
                    ],
                  );
                },
              ),
              const SizedBox(height: DesignTokens.spaceMd),
              // ── Buscador de clientes en tiempo real ───────────────────
              _CustomerSearchBar(),
            ],
          ),
        ),
        Expanded(
          child: customersAsync.when(
            data: (list) {
              final filtered = _filtered(list, query);
              if (filtered.isEmpty) {
                final emptyText = query.trim().isEmpty
                    ? AppStrings.customersEmpty
                    : AppStrings.customersNotFound;
                return _CenteredMessage(
                  text: emptyText,
                  icon: Icons.people_outline,
                );
              }
              return _CustomersList(
                customers: filtered,
                onTap: (customer) =>
                    CustomerDetailDialog.show(context, customer),
              );
            },
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (error, _) =>
                _ErrorState(onRetry: () => ref.refresh(customersListProvider)),
          ),
        ),
      ],
    );
  }

  /// Devuelve los clientes filtrados por el query de búsqueda.
  ///
  /// Coincidencia parcial e insensible a mayúsculas sobre nombre y correo, y
  /// sobre el teléfono normalizado (sin espacios, guiones ni paréntesis).
  List<Customer> _filtered(List<Customer> customers, String query) {
    if (query.trim().isEmpty) return customers;
    final q = query.trim().toLowerCase();
    final phoneDigits = query.replaceAll(RegExp(r'\D'), '');
    return customers.where((c) {
      if (c.name.toLowerCase().contains(q)) return true;
      if (c.email != null && c.email!.toLowerCase().contains(q)) return true;
      final phone = (c.phone ?? '').replaceAll(RegExp(r'\D'), '');
      if (phoneDigits.isNotEmpty &&
          phoneDigits.length >= 3 &&
          phone.contains(phoneDigits)) {
        return true;
      }
      return false;
    }).toList();
  }
}

/// Barra de búsqueda de clientes (stateless; el estado vive en el provider).
class _CustomerSearchBar extends ConsumerWidget {
  const _CustomerSearchBar();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final query = ref.watch(customerSearchQueryProvider);
    return TextField(
      onChanged: (value) =>
          ref.read(customerSearchQueryProvider.notifier).setQuery(value),
      style: const TextStyle(color: DesignTokens.white, fontSize: 14),
      decoration: InputDecoration(
        filled: true,
        fillColor: DesignTokens.bgElevated,
        labelText: AppStrings.customersSearchLabel,
        hintText: AppStrings.customersSearchHint,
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
                    ref.read(customerSearchQueryProvider.notifier).clear(),
                tooltip: AppStrings.customersSearchClear,
              )
            : null,
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
          borderSide: const BorderSide(color: DesignTokens.borderDim, width: 1),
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
    );
  }
}

class _CustomersList extends StatelessWidget {
  const _CustomersList({required this.customers, required this.onTap});

  final List<Customer> customers;
  final ValueSetter<Customer> onTap;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(DesignTokens.spaceMd),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          for (final customer in customers) ...<Widget>[
            InkWell(
              borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
              onTap: () => onTap(customer),
              child: Card(
                color: DesignTokens.navyCard,
                child: ListTile(
                  leading: const CircleAvatar(
                    backgroundColor: DesignTokens.neonGreen,
                    child: Icon(Icons.person, color: DesignTokens.midnightBlue),
                  ),
                  title: Text(
                    customer.name,
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      color: DesignTokens.white,
                    ),
                  ),
                  subtitle: Text(
                    '${customer.phone ?? '-'} · ${customer.email ?? '-'}',
                    style: const TextStyle(color: DesignTokens.white),
                  ),
                  trailing: customer.notes != null && customer.notes!.isNotEmpty
                      ? const Icon(Icons.note_outlined, size: 18)
                      : const Icon(
                          Icons.chevron_right,
                          size: 18,
                          color: DesignTokens.textMuted,
                        ),
                ),
              ),
            ),
            const SizedBox(height: DesignTokens.spaceSm),
          ],
        ],
      ),
    );
  }
}

class _CenteredMessage extends StatelessWidget {
  const _CenteredMessage({required this.text, required this.icon});

  final String text;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(icon, size: 40, color: scheme.onSurfaceVariant),
          const SizedBox(height: DesignTokens.spaceSm),
          Text(text, style: Theme.of(context).textTheme.bodyMedium),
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
            AppStrings.customersLoadError,
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: DesignTokens.spaceMd),
          FilledButton(onPressed: onRetry, child: const Text(AppStrings.retry)),
        ],
      ),
    );
  }
}
