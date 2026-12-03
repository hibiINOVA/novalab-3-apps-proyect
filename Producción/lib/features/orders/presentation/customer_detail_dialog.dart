import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:novalab_api/novalab_api.dart';

import '../../../core/config/app_providers.dart';
import '../../../core/i18n/app_formatters.dart';
import '../../../core/i18n/app_strings.dart';
import '../../../core/theme/design_tokens.dart';
import '../orders_providers.dart';

/// Diálogo de detalle de cliente con su historial de pedidos (P-09).
///
/// Estética Cyberpunk Industrial HUD: superficie `#111A2E`, borde
/// `#00FF87`, acentos neón y textos en `es-MX`.
class CustomerDetailDialog extends ConsumerWidget {
  const CustomerDetailDialog({super.key, required this.customer});

  final Customer customer;

  static Future<void> show(BuildContext context, Customer customer) {
    return showDialog<void>(
      context: context,
      builder: (_) => CustomerDetailDialog(customer: customer),
    );
  }

  /// Badge de estado con color semántico HUD.
  Widget _statusBadge(BuildContext context, OrderStatus status) {
    final Color color = switch (status) {
      OrderStatus.confirmed => DesignTokens.neonCyan,
      OrderStatus.queued => DesignTokens.neonCyan,
      OrderStatus.printing => DesignTokens.neonMint,
      OrderStatus.printed => DesignTokens.neonMint,
      OrderStatus.packed => DesignTokens.neonAmber,
      OrderStatus.shipped => DesignTokens.neonAmber,
      OrderStatus.delivered => DesignTokens.neonGreen,
      OrderStatus.cancelled => DesignTokens.neonCrimson,
    };
    final String label = switch (status) {
      OrderStatus.confirmed => AppStrings.orderStatusConfirmed,
      OrderStatus.queued => AppStrings.orderStatusQueued,
      OrderStatus.printing => AppStrings.orderStatusPrinting,
      OrderStatus.printed => AppStrings.orderStatusPrinted,
      OrderStatus.packed => AppStrings.orderStatusPacked,
      OrderStatus.shipped => AppStrings.orderStatusShipped,
      OrderStatus.delivered => AppStrings.orderStatusDelivered,
      OrderStatus.cancelled => AppStrings.orderStatusCancelled,
    };
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: DesignTokens.spaceSm,
        vertical: DesignTokens.spaceXs,
      ),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        border: Border.all(color: color, width: 1),
        borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
      ),
      child: Text(
        label,
        style: const TextStyle(
          color: DesignTokens.white,
          fontWeight: FontWeight.w700,
          fontSize: 11,
          letterSpacing: 0.08,
        ),
      ),
    );
  }

  /// Estado de un item de la fila del pedido.
  Widget _itemStateBadge(ItemState state) {
    final Color color = switch (state) {
      ItemState.pending => DesignTokens.textMuted,
      ItemState.queued => DesignTokens.neonCyan,
      ItemState.printing => DesignTokens.neonMint,
      ItemState.printed => DesignTokens.neonGreen,
      ItemState.failed => DesignTokens.neonCrimson,
    };
    final String label = switch (state) {
      ItemState.pending => 'Pendiente',
      ItemState.queued => 'En cola',
      ItemState.printing => 'Imprimiendo',
      ItemState.printed => 'Impreso',
      ItemState.failed => 'Falló',
    };
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: DesignTokens.spaceXs,
        vertical: 2,
      ),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        border: Border.all(color: color, width: 1),
        borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
      ),
      child: Text(
        label,
        style: const TextStyle(
          color: DesignTokens.white,
          fontWeight: FontWeight.w600,
          fontSize: 10,
          letterSpacing: 0.08,
        ),
      ),
    );
  }

  /// Copia texto al portapapeles y muestra un toast.
  void _copy(BuildContext context, String text, String toast) {
    if (text.isEmpty) return;
    Clipboard.setData(ClipboardData(text: text)).then((_) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(toast),
          backgroundColor: DesignTokens.bgElevated,
        ),
      );
    });
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final ordersAsync = ref.watch(ordersByCustomerProvider(customer.id));

    return Dialog(
      backgroundColor: DesignTokens.bgElevated,
      child: ConstrainedBox(
        constraints: const BoxConstraints(
          minWidth: 560,
          maxWidth: 920,
          maxHeight: double.infinity,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            // ── Cabecera HUD ────────────────────────────────────────────
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(DesignTokens.spaceMd),
              decoration: BoxDecoration(
                border: Border(
                  bottom: BorderSide(
                    color: DesignTokens.borderGlow.withValues(alpha: 0.6),
                    width: 1,
                  ),
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Row(
                    children: <Widget>[
                      const Icon(
                        Icons.person,
                        color: DesignTokens.neonGreen,
                        size: 28,
                      ),
                      const SizedBox(width: DesignTokens.spaceSm),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Text(
                              AppStrings.customerDetailTitle,
                              style: const TextStyle(
                                color: DesignTokens.neonGreen,
                                fontWeight: FontWeight.w800,
                                fontSize: 16,
                                letterSpacing: 0.04,
                              ),
                            ),
                            const SizedBox(height: DesignTokens.spaceXs),
                            Text(
                              customer.name,
                              style: const TextStyle(
                                color: DesignTokens.white,
                                fontWeight: FontWeight.w700,
                                fontSize: 20,
                                letterSpacing: 0.02,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Column(
                        children: <Widget>[
                          FilledButton.icon(
                            onPressed: () =>
                                _copy(context, _customerData(customer),
                                    AppStrings.customerDetailDataCopied),
                            icon: const Icon(
                              Icons.copy,
                              size: 18,
                              color: DesignTokens.neonGreen,
                            ),
                            label: const Text(
                              AppStrings.customerDetailCopyData,
                              style: TextStyle(
                                color: DesignTokens.neonGreen,
                                fontSize: 12,
                              ),
                            ),
                          ),
                          const SizedBox(height: DesignTokens.spaceSm),
                          FilledButton.icon(
                            onPressed: () {
                              Navigator.of(context).pop();
                              NewOrderDialogPreselect.show(context, customer);
                            },
                            icon: const Icon(
                              Icons.add,
                              size: 18,
                              color: DesignTokens.neonGreen,
                            ),
                            label: const Text(
                              AppStrings.customerDetailCreateOrder,
                              style: TextStyle(
                                color: DesignTokens.neonGreen,
                                fontSize: 12,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: DesignTokens.spaceMd),
                  // Datos del cliente
                  _detailRow(
                    Icons.phone_outlined,
                    customer.phone ?? '-',
                    label: AppStrings.customerPhoneLabel,
                  ),
                  _detailRow(
                    Icons.alternate_email,
                    customer.email ?? '-',
                    label: AppStrings.customerEmailLabel,
                  ),
                  if (customer.notes != null &&
                      customer.notes!.isNotEmpty) ...<Widget>[
                    const SizedBox(height: DesignTokens.spaceSm),
                    _detailRow(
                      Icons.note_outlined,
                      customer.notes!,
                      label: AppStrings.customerNotesLabel,
                    ),
                  ],
                ],
              ),
            ),

            // ── Historial de pedidos ────────────────────────────────────
            Expanded(
              child: ordersAsync.when(
                data: (orders) => Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: <Widget>[
                    Padding(
                      padding: const EdgeInsets.all(DesignTokens.spaceMd),
                      child: Row(
                        children: <Widget>[
                          const Icon(
                            Icons.receipt_long,
                            color: DesignTokens.neonCyan,
                            size: 20,
                          ),
                          const SizedBox(width: DesignTokens.spaceSm),
                          Text(
                            '${AppStrings.customerDetailOrders} '
                            '(${orders.length})',
                            style: const TextStyle(
                              color: DesignTokens.textPrimary,
                              fontWeight: FontWeight.w700,
                              fontSize: 15,
                              letterSpacing: 0.04,
                            ),
                          ),
                          const Spacer(),
                          Text(
                            '${AppStrings.customerDetailTotalOrders}: '
                            '${orders.length}',
                            style: const TextStyle(
                              color: DesignTokens.textMuted,
                              fontSize: 13,
                            ),
                          ),
                        ],
                      ),
                    ),
                    if (orders.isEmpty)
                      Expanded(
                        child: const _CenteredMessage(
                          text: AppStrings.customerDetailNoOrders,
                          icon: Icons.receipt_outlined,
                        ),
                      )
                    else
                      Expanded(
                        child: SingleChildScrollView(
                          padding: const EdgeInsets.symmetric(
                            horizontal: DesignTokens.spaceMd,
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: <Widget>[
                              for (final order in orders) ...<Widget>[
                                _OrderCard(order: order),
                                const SizedBox(
                                  height: DesignTokens.spaceSm,
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
                loading: () =>
                    const Center(child: CircularProgressIndicator()),
                error: (_, __) => Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: <Widget>[
                      const Icon(
                        Icons.error_outline,
                        color: DesignTokens.danger,
                        size: 40,
                      ),
                      const SizedBox(height: DesignTokens.spaceSm),
                      Text(
                        AppStrings.customerDetailOrdersLoadError,
                        style: const TextStyle(color: DesignTokens.textPrimary),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _detailRow(IconData icon, String value, {required String label}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: DesignTokens.spaceXs),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Icon(icon, color: DesignTokens.textMuted, size: 18),
          const SizedBox(width: DesignTokens.spaceSm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  label,
                  style: const TextStyle(
                    color: DesignTokens.textMuted,
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 0.1,
                  ),
                ),
                const SizedBox(height: 2),
                SelectableText(
                  value,
                  style: const TextStyle(
                    color: DesignTokens.white,
                    fontSize: 14,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  String _customerData(Customer c) => '''
Nombre: ${c.name}
Teléfono: ${c.phone ?? '-'}
Correo: ${c.email ?? '-'}
Notas: ${c.notes ?? '-'}
''';
}

/// Tarjeta de un pedido dentro del detalle del cliente.
class _OrderCard extends ConsumerWidget {
  const _OrderCard({required this.order});

  final OrderSummary order;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // Cada OrderSummary ya trae folio, estado, fechas, total, conteo de items.
    return Card(
      color: DesignTokens.navyCard,
      child: Padding(
        padding: const EdgeInsets.all(DesignTokens.spaceMd),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Row(
              children: <Widget>[
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Row(
                        children: <Widget>[
                          Text(
                            order.folio,
                            style: const TextStyle(
                              color: DesignTokens.neonMint,
                              fontWeight: FontWeight.w800,
                              fontSize: 15,
                              letterSpacing: 0.04,
                            ),
                          ),
                          const SizedBox(width: DesignTokens.spaceSm),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: DesignTokens.spaceXs,
                              vertical: 1,
                            ),
                            decoration: BoxDecoration(
                              color: DesignTokens.borderDim.withValues(
                                alpha: 0.5,
                              ),
                              borderRadius: BorderRadius.circular(
                                DesignTokens.radiusSm,
                              ),
                            ),
                            child: Text(
                              order.createdAt == null
                                  ? ''
                                  : AppFormatters.dateMedium(
                                      order.createdAt!,
                                    ),
                              style: const TextStyle(
                                color: DesignTokens.textMuted,
                                fontSize: 11,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: DesignTokens.spaceSm),
                      Text(
                        '${AppStrings.orderCustomer}: ${order.customerName}',
                        style: const TextStyle(
                          color: DesignTokens.textPrimary,
                          fontSize: 13,
                        ),
                      ),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: <Widget>[
                    _statusBadge(context, order.status),
                    const SizedBox(height: DesignTokens.spaceSm),
                    Text(
                      AppFormatters.currency(order.total, 'MXN'),
                      style: const TextStyle(
                        color: DesignTokens.white,
                        fontWeight: FontWeight.w700,
                        fontSize: 14,
                      ),
                    ),
                  ],
                ),
              ],
            ),
            const SizedBox(height: DesignTokens.spaceMd),
            const Divider(color: DesignTokens.borderDim, height: 1),
            const SizedBox(height: DesignTokens.spaceMd),
            // Items y envío del detalle completo se obtienen por order.id.
            _OrderDetailInline(orderId: order.id),
          ],
        ),
      ),
    );
  }

  Widget _statusBadge(BuildContext context, OrderStatus status) {
    final Color color = switch (status) {
      OrderStatus.confirmed => DesignTokens.neonCyan,
      OrderStatus.queued => DesignTokens.neonCyan,
      OrderStatus.printing => DesignTokens.neonMint,
      OrderStatus.printed => DesignTokens.neonMint,
      OrderStatus.packed => DesignTokens.neonAmber,
      OrderStatus.shipped => DesignTokens.neonAmber,
      OrderStatus.delivered => DesignTokens.neonGreen,
      OrderStatus.cancelled => DesignTokens.neonCrimson,
    };
    final String label = switch (status) {
      OrderStatus.confirmed => AppStrings.orderStatusConfirmed,
      OrderStatus.queued => AppStrings.orderStatusQueued,
      OrderStatus.printing => AppStrings.orderStatusPrinting,
      OrderStatus.printed => AppStrings.orderStatusPrinted,
      OrderStatus.packed => AppStrings.orderStatusPacked,
      OrderStatus.shipped => AppStrings.orderStatusShipped,
      OrderStatus.delivered => AppStrings.orderStatusDelivered,
      OrderStatus.cancelled => AppStrings.orderStatusCancelled,
    };
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: DesignTokens.spaceSm,
        vertical: DesignTokens.spaceXs,
      ),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        border: Border.all(color: color, width: 1),
        borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
      ),
      child: Text(
        label,
        style: const TextStyle(
          color: DesignTokens.white,
          fontWeight: FontWeight.w700,
          fontSize: 11,
          letterSpacing: 0.08,
        ),
      ),
    );
  }
}

/// Detalle inline (items, fechas, envío, enlace de seguimiento) de un pedido.
class _OrderDetailInline extends ConsumerWidget {
  const _OrderDetailInline({required this.orderId});

  final int orderId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detailAsync = ref.watch(orderDetailProvider(orderId));
    return detailAsync.when(
      data: (detail) {
        if (detail == null) return const SizedBox.shrink();
        final items = detail.items;
        final shipment = detail.shipment;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Row(
              children: <Widget>[
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        'Piezas',
                        style: const TextStyle(
                          color: DesignTokens.textMuted,
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.1,
                        ),
                      ),
                      const SizedBox(height: DesignTokens.spaceXs),
                      ...items.map(
                        (item) => Padding(
                          padding: const EdgeInsets.only(
                              bottom: DesignTokens.spaceXs),
                          child: Row(
                            children: <Widget>[
                              Expanded(
                                child: Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.start,
                                  children: <Widget>[
                                    Text(
                                      '${item.productName}'
                                      '${item.color != null
                                          ? ' · ${item.color}'
                                          : ''}',
                                      style: const TextStyle(
                                        color: DesignTokens.white,
                                        fontSize: 13,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    Text(
                                      'Impreso '
                                      '${item.printedQuantity} / '
                                      '${item.quantity}',
                                      style: const TextStyle(
                                        color: DesignTokens.textMuted,
                                        fontSize: 12,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: DesignTokens.spaceSm),
                              _ItemStateChip(state: item.state),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                if (shipment != null) ...<Widget>[
                  const VerticalDivider(
                    color: DesignTokens.borderDim,
                    width: 1,
                  ),
                  const SizedBox(width: DesignTokens.spaceMd),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          'Envío',
                          style: const TextStyle(
                            color: DesignTokens.textMuted,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            letterSpacing: 0.1,
                          ),
                        ),
                        const SizedBox(height: DesignTokens.spaceXs),
                        Text(
                          shipment.carrier,
                          style: const TextStyle(
                            color: DesignTokens.white,
                            fontWeight: FontWeight.w600,
                            fontSize: 13,
                          ),
                        ),
                        if (shipment.trackingNumber != null &&
                            shipment.trackingNumber!.isNotEmpty) ...<Widget>[
                          const SizedBox(height: DesignTokens.spaceXs),
                          Text(
                            'Guía: ${shipment.trackingNumber}',
                            style: const TextStyle(
                              color: DesignTokens.textPrimary,
                              fontSize: 12,
                            ),
                          ),
                        ],
                        if (shipment.trackingUrl != null &&
                            shipment.trackingUrl!.isNotEmpty) ...<Widget>[
                          const SizedBox(height: DesignTokens.spaceSm),
                          _TrackingLink(url: shipment.trackingUrl!),
                        ],
                      ],
                    ),
                  ),
                ],
              ],
            ),
            if (detail.promisedDate != null) ...<Widget>[
              const SizedBox(height: DesignTokens.spaceMd),
              const Divider(color: DesignTokens.borderDim, height: 1),
              const SizedBox(height: DesignTokens.spaceMd),
              Row(
                children: <Widget>[
                  const Icon(
                    Icons.event,
                    color: DesignTokens.textMuted,
                    size: 16,
                  ),
                  const SizedBox(width: DesignTokens.spaceSm),
                  Text(
                    'Entrega estimada: '
                    '${AppFormatters.dateMedium(detail.promisedDate!)}',
                    style: const TextStyle(
                      color: DesignTokens.textPrimary,
                      fontSize: 13,
                    ),
                  ),
                ],
              ),
            ],
          ],
        );
      },
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (_, __) => const SizedBox.shrink(),
    );
  }
}

/// Chip del estado de un item.
class _ItemStateChip extends StatelessWidget {
  const _ItemStateChip({required this.state});

  final ItemState state;

  @override
  Widget build(BuildContext context) {
    final Color color = switch (state) {
      ItemState.pending => DesignTokens.textMuted,
      ItemState.queued => DesignTokens.neonCyan,
      ItemState.printing => DesignTokens.neonMint,
      ItemState.printed => DesignTokens.neonGreen,
      ItemState.failed => DesignTokens.neonCrimson,
    };
    final String label = switch (state) {
      ItemState.pending => 'Pendiente',
      ItemState.queued => 'En cola',
      ItemState.printing => 'Imprimiendo',
      ItemState.printed => 'Impreso',
      ItemState.failed => 'Falló',
    };
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: DesignTokens.spaceXs,
        vertical: 2,
      ),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        border: Border.all(color: color, width: 1),
        borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
      ),
      child: Text(
        label,
        style: const TextStyle(
          color: DesignTokens.white,
          fontWeight: FontWeight.w600,
          fontSize: 10,
          letterSpacing: 0.08,
        ),
      ),
    );
  }
}

/// Enlace de seguimiento público con botón copiar.
class _TrackingLink extends ConsumerWidget {
  const _TrackingLink({required this.url});

  final String url;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Row(
      children: <Widget>[
        Expanded(
          child: SelectableText(
            url,
            style: const TextStyle(
              color: DesignTokens.neonCyan,
              fontSize: 12,
              decoration: TextDecoration.underline,
            ),
          ),
        ),
        const SizedBox(width: DesignTokens.spaceXs),
        IconButton(
          icon: const Icon(Icons.copy, size: 16),
          color: DesignTokens.neonCyan,
          onPressed: () {
            Clipboard.setData(ClipboardData(text: url)).then((_) {
              if (!context.mounted) return;
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: const Text(
                    AppStrings.customerDetailTrackingCopied,
                  ),
                  backgroundColor: DesignTokens.bgElevated,
                ),
              );
            });
          },
          tooltip: AppStrings.customerDetailCopyTracking,
        ),
      ],
    );
  }
}

/// Mensaje centrado de estado vacío.
class _CenteredMessage extends StatelessWidget {
  const _CenteredMessage({required this.text, required this.icon});

  final String text;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(icon, size: 40, color: DesignTokens.textMuted),
          const SizedBox(height: DesignTokens.spaceSm),
          Text(
            text,
            style: const TextStyle(color: DesignTokens.textPrimary),
          ),
        ],
      ),
    );
  }
}

/// Detalle completo de un pedido por ID (usa `GET /api/orders/{orderId}`).
final orderDetailProvider =
    FutureProvider.family<OrderDetail?, int>((ref, orderId) async {
      final response = await ref
          .read(novalabApiProvider)
          .getOrdersApi()
          .getOrder(orderId: orderId);
      return response.data;
    });

/// Diálogo para crear un pedido preseleccionando a un cliente (P-09).
///
/// Reutiliza el flujo de `NewOrderDialog` rellenando el cliente ya elegido.
class NewOrderDialogPreselect extends ConsumerStatefulWidget {
  const NewOrderDialogPreselect({super.key, required this.customer});

  final Customer customer;

  static Future<void> show(BuildContext context, Customer customer) {
    return showDialog<void>(
      context: context,
      builder: (_) => NewOrderDialogPreselect(customer: customer),
    );
  }

  @override
  ConsumerState<NewOrderDialogPreselect> createState() =>
      _NewOrderDialogPreselectState();
}

class _NewOrderDialogPreselectState
    extends ConsumerState<NewOrderDialogPreselect> {
  bool _submitting = false;
  String? _submitError;

  Future<void> _submit() async {
    final itemsInput = <OrderItemInput>[
      OrderItemInput(
        (b) => b
          ..productId = 1
          ..quantity = 1
          ..color = null,
      ),
    ];

    setState(() {
      _submitting = true;
      _submitError = null;
    });

    try {
      final order = await ref
          .read(ordersListProvider.notifier)
          .createOrder(
            customerId: widget.customer.id,
            customerName: null,
            customerPhone: null,
            items: itemsInput,
          );
      if (!mounted) return;
      if (order != null) {
        Navigator.of(context).pop(order);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text(AppStrings.orderSuccess)),
        );
      } else {
        setState(() {
          _submitting = false;
          _submitError = AppStrings.orderError;
        });
      }
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _submitting = false;
        _submitError = AppStrings.orderError;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      backgroundColor: DesignTokens.bgElevated,
      title: const Row(
        children: <Widget>[
          Icon(Icons.print, color: DesignTokens.neonGreen),
          SizedBox(width: DesignTokens.spaceSm),
          Text(
            AppStrings.orderNew,
            style: TextStyle(color: DesignTokens.white),
          ),
        ],
      ),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Container(
              padding: const EdgeInsets.all(DesignTokens.spaceSm),
              decoration: BoxDecoration(
                color: DesignTokens.ecoGreenDim,
                borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
                border: Border.all(
                  color: DesignTokens.neonGreen.withValues(alpha: 0.5),
                ),
              ),
              child: Row(
                children: <Widget>[
                  const Icon(
                    Icons.check_circle,
                    color: DesignTokens.neonGreen,
                    size: 20,
                  ),
                  const SizedBox(width: DesignTokens.spaceSm),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          AppStrings.orderCustomer,
                          style: const TextStyle(
                            color: DesignTokens.textMuted,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          widget.customer.name,
                          style: const TextStyle(
                            color: DesignTokens.white,
                            fontWeight: FontWeight.w700,
                            fontSize: 15,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: DesignTokens.spaceMd),
            Text(
              'Producto: Vaso (PETG, Negro) — Cantidad: 1',
              style: const TextStyle(
                color: DesignTokens.textPrimary,
                fontSize: 13,
              ),
            ),
            const SizedBox(height: DesignTokens.spaceMd),
            Row(
              children: <Widget>[
                TextButton(
                  onPressed: _submitting ? null : () => Navigator.of(context).pop(),
                  child: const Text(AppStrings.cancel),
                ),
                const Spacer(),
                FilledButton(
                  onPressed: _submitting ? null : _submit,
                  child: _submitting
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Text(AppStrings.orderSubmit),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
