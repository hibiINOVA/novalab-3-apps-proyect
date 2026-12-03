import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:novalab_api/novalab_api.dart';

import '../../../core/config/app_providers.dart';
import '../../../core/i18n/app_strings.dart';
import '../../../core/theme/design_tokens.dart';
import '../queue_providers.dart';
import '../../printers/printers_providers.dart';

/// Resultado del diálogo de inicio de impresión (BE-05): confirmación
/// explícita + G-code opcional adjunto.
class StartPrintResult {
  const StartPrintResult({this.gcodeBytes, this.gcodeName});

  final Uint8List? gcodeBytes;
  final String? gcodeName;
}

class PrintActions extends ConsumerWidget {
  const PrintActions({super.key, required this.item});

  final QueueItem item;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (item.state == ItemState.queued) {
      final printerName = _printerName(ref, item.printerId);
      return FilledButton.tonalIcon(
        onPressed: () => _start(context, ref),
        icon: const Icon(Icons.play_arrow),
        label: Text('${AppStrings.printStart} — $printerName'),
      );
    }
    if (item.state == ItemState.printing) {
      return Wrap(
        spacing: DesignTokens.spaceSm,
        children: <Widget>[
          FilledButton.tonalIcon(
            onPressed: () => _complete(context, ref),
            icon: const Icon(Icons.check_circle_outline),
            label: const Text(AppStrings.printComplete),
          ),
          OutlinedButton.icon(
            onPressed: () => _fail(context, ref),
            icon: const Icon(Icons.error_outline),
            label: const Text(AppStrings.printFail),
          ),
        ],
      );
    }
    if (item.state == ItemState.failed) {
      return FilledButton.tonalIcon(
        onPressed: () => _reprint(context, ref),
        icon: const Icon(Icons.refresh),
        label: const Text(AppStrings.printReprint),
      );
    }
    return const SizedBox.shrink();
  }

  Future<void> _start(BuildContext context, WidgetRef ref) async {
    final messenger = ScaffoldMessenger.of(context);
    final result = await showDialog<StartPrintResult>(
      context: context,
      builder: (_) => const _StartPrintDialog(),
    );
    if (result == null) return;

    try {
      final printerId = item.printerId;
      if (printerId == null) throw StateError('Item sin impresora');
      final job = await ref
          .read(novalabApiProvider)
          .getPrintJobsApi()
          .startPrintJob(
            printJobStartRequest: PrintJobStartRequest(
              (b) => b
                ..itemId = item.id
                ..printerId = printerId,
            ),
          );
      final jobId = job.data?.id;
      if (jobId != null) {
        ref.read(printJobIdsProvider.notifier).registerJob(item.id, jobId);
      }
      final gcodeBytes = result.gcodeBytes;
      final gcodeName = result.gcodeName;
      if (gcodeBytes != null && gcodeName != null && jobId != null) {
        // El job ya arrancó; subir el G-code es un paso adicional (si falla,
        // el job sigue vivo y se avisa al operador).
        try {
          await ref
              .read(novalabApiProvider)
              .getPrintJobsApi()
              .uploadPrintJobGcode(
                jobId: jobId,
                file: MultipartFile.fromBytes(gcodeBytes, filename: gcodeName),
              );
          messenger.showSnackBar(
            const SnackBar(content: Text(AppStrings.printStartedWithGcode)),
          );
        } catch (_) {
          messenger.showSnackBar(
            const SnackBar(content: Text(AppStrings.printGcodeUploadError)),
          );
        }
        return;
      }
      messenger.showSnackBar(
        SnackBar(
          content: Text(
            job.statusCode == 201
                ? AppStrings.printStarted
                : AppStrings.printActionError,
          ),
        ),
      );
    } catch (_) {
      messenger.showSnackBar(
        const SnackBar(content: Text(AppStrings.printStartError)),
      );
    }
  }

  Future<void> _complete(BuildContext context, WidgetRef ref) async {
    final messenger = ScaffoldMessenger.of(context);
    try {
      final jobId = ref.read(printJobIdsProvider.notifier).jobIdFor(item.id);
      if (jobId == null) throw StateError('Sin job');
      await ref
          .read(novalabApiProvider)
          .getPrintJobsApi()
          .completePrintJob(jobId: jobId);
      ref.read(printJobIdsProvider.notifier).clearJob(item.id);
      messenger.showSnackBar(
        const SnackBar(content: Text(AppStrings.printCompleted)),
      );
    } catch (_) {
      messenger.showSnackBar(
        const SnackBar(content: Text(AppStrings.printActionError)),
      );
    }
  }

  Future<void> _fail(BuildContext context, WidgetRef ref) async {
    final controller = TextEditingController();
    final formKey = GlobalKey<FormState>();
    final messenger = ScaffoldMessenger.of(context);

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text(AppStrings.printFailTitle),
        content: Form(
          key: formKey,
          child: TextFormField(
            controller: controller,
            autofocus: true,
            decoration: const InputDecoration(
              hintText: AppStrings.printFailReasonHint,
              border: OutlineInputBorder(),
            ),
            minLines: 2,
            maxLines: 3,
            validator: (value) {
              if (value == null || value.trim().isEmpty) {
                return AppStrings.printFailRequired;
              }
              return null;
            },
          ),
        ),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text(AppStrings.printCancel),
          ),
          FilledButton(
            onPressed: () {
              if (formKey.currentState?.validate() ?? false) {
                Navigator.of(context).pop(true);
              }
            },
            child: const Text(AppStrings.printConfirm),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    try {
      final jobId = ref.read(printJobIdsProvider.notifier).jobIdFor(item.id);
      if (jobId == null) throw StateError('Sin job');
      await ref
          .read(novalabApiProvider)
          .getPrintJobsApi()
          .failPrintJob(
            jobId: jobId,
            printJobFailRequest: PrintJobFailRequest(
              (b) => b..reason = controller.text.trim(),
            ),
          );
      ref.read(printJobIdsProvider.notifier).clearJob(item.id);
      messenger.showSnackBar(
        const SnackBar(content: Text(AppStrings.printFailed)),
      );
    } catch (_) {
      messenger.showSnackBar(
        const SnackBar(content: Text(AppStrings.printActionError)),
      );
    }
  }

  Future<void> _reprint(BuildContext context, WidgetRef ref) async {
    final messenger = ScaffoldMessenger.of(context);
    try {
      final jobId = ref.read(printJobIdsProvider.notifier).jobIdFor(item.id);
      if (jobId == null) throw StateError('Sin job');
      final reprinted = await ref
          .read(novalabApiProvider)
          .getPrintJobsApi()
          .reprintJob(jobId: jobId);
      if (reprinted.data != null) {
        ref
            .read(printJobIdsProvider.notifier)
            .registerJob(item.id, reprinted.data!.id);
      }
      messenger.showSnackBar(
        const SnackBar(content: Text(AppStrings.printReprinted)),
      );
    } catch (_) {
      messenger.showSnackBar(
        const SnackBar(content: Text(AppStrings.printActionError)),
      );
    }
  }

  String _printerName(WidgetRef ref, int? printerId) {
    if (printerId == null) return '';
    final printers = ref.read(printersProvider).value;
    if (printers == null) return '#$printerId';
    for (final p in printers) {
      if (p.id == printerId) return p.name;
    }
    return '#$printerId';
  }
}

/// Diálogo de confirmación de inicio de impresión (BE-05) con G-code opcional.
class _StartPrintDialog extends StatefulWidget {
  const _StartPrintDialog();

  @override
  State<_StartPrintDialog> createState() => _StartPrintDialogState();
}

class _StartPrintDialogState extends State<_StartPrintDialog> {
  Uint8List? _gcodeBytes;
  String? _gcodeName;
  String? _error;

  Future<void> _pickGcode() async {
    try {
      final picked = await FilePicker.pickFiles(
        type: FileType.custom,
        allowedExtensions: const <String>['gcode', 'gco', 'g'],
      );
      if (picked.isEmpty) return;
      final file = picked.single;
      final bytes = await file.readAsBytes();
      setState(() {
        _gcodeBytes = bytes;
        _gcodeName = file.name;
        _error = null;
      });
    } catch (_) {
      setState(() => _error = AppStrings.printGcodePickError);
    }
  }

  void _clearGcode() {
    setState(() {
      _gcodeBytes = null;
      _gcodeName = null;
      _error = null;
    });
  }

  void _confirm() {
    Navigator.of(
      context,
    ).pop(StartPrintResult(gcodeBytes: _gcodeBytes, gcodeName: _gcodeName));
  }

  @override
  Widget build(BuildContext context) {
    final hasFile = _gcodeName != null;
    return AlertDialog(
      title: const Text(AppStrings.printStartTitle),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          const Text(AppStrings.printStartConfirm),
          const SizedBox(height: DesignTokens.spaceSm),
          const Text(AppStrings.printStartWarning),
          const SizedBox(height: DesignTokens.spaceMd),
          OutlinedButton.icon(
            onPressed: _pickGcode,
            icon: const Icon(Icons.attach_file_outlined),
            label: const Text(AppStrings.printAttachGcode),
          ),
          if (hasFile) ...<Widget>[
            const SizedBox(height: DesignTokens.spaceSm),
            Container(
              padding: const EdgeInsets.symmetric(
                horizontal: DesignTokens.spaceSm,
                vertical: DesignTokens.spaceXs,
              ),
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.surfaceContainerHighest,
                borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  const Icon(Icons.insert_drive_file_outlined, size: 16),
                  const SizedBox(width: DesignTokens.spaceXs),
                  Flexible(
                    child: Text(
                      _gcodeName!,
                      style: Theme.of(context).textTheme.bodySmall,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  IconButton(
                    tooltip: AppStrings.printGcodeClear,
                    icon: const Icon(Icons.close, size: 16),
                    onPressed: _clearGcode,
                  ),
                ],
              ),
            ),
          ],
          if (_error != null) ...<Widget>[
            const SizedBox(height: DesignTokens.spaceSm),
            Text(_error!, style: const TextStyle(color: DesignTokens.danger)),
          ],
        ],
      ),
      actions: <Widget>[
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text(AppStrings.printCancel),
        ),
        FilledButton(
          onPressed: _confirm,
          child: const Text(AppStrings.printConfirm),
        ),
      ],
    );
  }
}
