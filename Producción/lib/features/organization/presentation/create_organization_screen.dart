import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:novalab_api/novalab_api.dart';

import '../../../core/i18n/app_strings.dart';
import '../../../core/theme/design_tokens.dart';
import '../../auth/auth_providers.dart';
import '../organization_providers.dart';

/// Pantalla para que el Dueño cree su organización al iniciar por primera vez.
class CreateOrganizationScreen extends ConsumerStatefulWidget {
  const CreateOrganizationScreen({super.key});

  @override
  ConsumerState<CreateOrganizationScreen> createState() =>
      _CreateOrganizationScreenState();
}

class _CreateOrganizationScreenState
    extends ConsumerState<CreateOrganizationScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _visionController = TextEditingController();
  final _missionController = TextEditingController();
  bool _loading = false;
  String? _error;
  Organization? _createdOrg;

  @override
  void dispose() {
    _nameController.dispose();
    _descriptionController.dispose();
    _visionController.dispose();
    _missionController.dispose();
    super.dispose();
  }

  String? _trimmed(TextEditingController controller) {
    final value = controller.text.trim();
    return value.isEmpty ? null : value;
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final name = _nameController.text.trim();
      final org = await ref
          .read(organizationStatusProvider.notifier)
          .createOrganization(
            name,
            description: _trimmed(_descriptionController),
            vision: _trimmed(_visionController),
            mission: _trimmed(_missionController),
          );

      if (!mounted) return;
      if (org != null) {
        setState(() {
          _loading = false;
          _createdOrg = org;
        });
      } else {
        setState(() {
          _loading = false;
          _error = 'No se pudo crear la organización. Intenta con otro nombre.';
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Error al crear la organización. Intenta de nuevo.';
      });
    }
  }

  Future<void> _pickLogo(Organization org) async {
    try {
      final picked = await FilePicker.pickFiles(
        type: FileType.custom,
        allowedExtensions: const <String>['png', 'jpg', 'jpeg', 'webp'],
      );
      if (picked.isEmpty) return;
      final file = picked.single;
      final bytes = await file.readAsBytes();
      final name = file.name;
      final ok = await ref
          .read(organizationStatusProvider.notifier)
          .uploadLogo(bytes: bytes, filename: name);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            ok ? AppStrings.orgLogoUpdated : AppStrings.orgLogoError,
          ),
          backgroundColor: ok ? DesignTokens.neonGreen : null,
        ),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text(AppStrings.orgLogoError)));
    }
  }

  void _copyId(String code) {
    Clipboard.setData(ClipboardData(text: code));
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text(AppStrings.orgCopied),
        duration: Duration(seconds: 2),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text(AppStrings.appTitle),
        actions: <Widget>[
          TextButton.icon(
            onPressed: () =>
                ref.read(authControllerProvider.notifier).signOut(),
            icon: const Icon(Icons.logout, size: 18),
            label: const Text(AppStrings.logout),
          ),
        ],
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(DesignTokens.spaceLg),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: Container(
              decoration: BoxDecoration(
                color: theme.colorScheme.surface,
                borderRadius: BorderRadius.circular(DesignTokens.radiusMd),
                border: Border.all(
                  color: DesignTokens.borderDim.withValues(alpha: 0.6),
                  width: 1,
                ),
              ),
              child: Padding(
                padding: const EdgeInsets.all(DesignTokens.spaceXl),
                child: _createdOrg != null
                    ? _buildSuccessView(context, _createdOrg!)
                    : _buildFormView(context, theme),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildFormView(BuildContext context, ThemeData theme) {
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(
            Icons.business_outlined,
            size: 48,
            color: theme.colorScheme.primary,
          ),
          const SizedBox(height: DesignTokens.spaceMd),
          Text(
            AppStrings.orgCreateTitle,
            style: theme.textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.w700,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: DesignTokens.spaceSm),
          Text(
            AppStrings.orgCreateSubtitle,
            style: theme.textTheme.bodyMedium?.copyWith(
              color: theme.colorScheme.onSurfaceVariant,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: DesignTokens.spaceXl),
          if (_error != null) ...<Widget>[
            Container(
              padding: const EdgeInsets.all(DesignTokens.spaceSm),
              decoration: BoxDecoration(
                color: DesignTokens.danger.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(DesignTokens.radiusSm),
              ),
              child: Row(
                children: <Widget>[
                  const Icon(
                    Icons.error_outline,
                    color: DesignTokens.danger,
                    size: 20,
                  ),
                  const SizedBox(width: DesignTokens.spaceSm),
                  Expanded(
                    child: Text(
                      _error!,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: DesignTokens.danger,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: DesignTokens.spaceMd),
          ],
          TextFormField(
            controller: _nameController,
            decoration: const InputDecoration(
              labelText: AppStrings.orgNameLabel,
              hintText: AppStrings.orgNameHint,
              prefixIcon: Icon(Icons.storefront_outlined),
              border: OutlineInputBorder(),
            ),
            validator: (value) {
              final v = value?.trim() ?? '';
              if (v.isEmpty) return AppStrings.orgNameRequired;
              if (v.length < 2) return AppStrings.orgNameTooShort;
              return null;
            },
            onFieldSubmitted: (_) => _submit(),
          ),
          const SizedBox(height: DesignTokens.spaceMd),
          TextFormField(
            controller: _descriptionController,
            minLines: 1,
            maxLines: 2,
            decoration: const InputDecoration(
              labelText: AppStrings.orgDescriptionLabel,
              hintText: AppStrings.orgDescriptionHint,
              prefixIcon: Icon(Icons.notes_outlined),
              border: OutlineInputBorder(),
              alignLabelWithHint: true,
            ),
          ),
          const SizedBox(height: DesignTokens.spaceMd),
          TextFormField(
            controller: _visionController,
            minLines: 1,
            maxLines: 2,
            decoration: const InputDecoration(
              labelText: AppStrings.orgVisionLabel,
              hintText: AppStrings.orgVisionHint,
              prefixIcon: Icon(Icons.visibility_outlined),
              border: OutlineInputBorder(),
              alignLabelWithHint: true,
            ),
          ),
          const SizedBox(height: DesignTokens.spaceMd),
          TextFormField(
            controller: _missionController,
            minLines: 1,
            maxLines: 2,
            decoration: const InputDecoration(
              labelText: AppStrings.orgMissionLabel,
              hintText: AppStrings.orgMissionHint,
              prefixIcon: Icon(Icons.flag_outlined),
              border: OutlineInputBorder(),
              alignLabelWithHint: true,
            ),
          ),
          const SizedBox(height: DesignTokens.spaceLg),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: DesignTokens.neonMint,
              foregroundColor: DesignTokens.bgVoid,
              minimumSize: const Size(0, 48),
              textStyle: const TextStyle(
                fontWeight: FontWeight.w700,
                fontSize: 14,
                letterSpacing: 0.04,
              ),
            ),
            onPressed: _loading ? null : _submit,
            child: _loading
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Text(AppStrings.orgCreateSubmit),
          ),
        ],
      ),
    );
  }

  Widget _buildSuccessView(BuildContext context, Organization org) {
    final theme = Theme.of(context);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        const Icon(
          Icons.check_circle_outline,
          size: 56,
          color: DesignTokens.neonGreen,
        ),
        const SizedBox(height: DesignTokens.spaceMd),
        Text(
          AppStrings.orgCreatedSuccess,
          style: theme.textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
          ),
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: DesignTokens.spaceSm),
        Text(
          org.name,
          style: theme.textTheme.titleMedium?.copyWith(
            color: theme.colorScheme.primary,
            fontWeight: FontWeight.w600,
          ),
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: DesignTokens.spaceLg),
        Text(
          AppStrings.orgIdCopyHint,
          style: theme.textTheme.bodyMedium?.copyWith(
            color: theme.colorScheme.onSurfaceVariant,
          ),
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: DesignTokens.spaceSm),
        Container(
          padding: const EdgeInsets.symmetric(
            horizontal: DesignTokens.spaceMd,
            vertical: DesignTokens.spaceSm,
          ),
          decoration: BoxDecoration(
            color: theme.colorScheme.surfaceContainerHighest,
            borderRadius: BorderRadius.circular(DesignTokens.radiusMd),
            border: Border.all(color: theme.colorScheme.outlineVariant),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: <Widget>[
              SelectableText(
                org.code,
                style: theme.textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.5,
                  color: theme.colorScheme.primary,
                ),
              ),
              const SizedBox(width: DesignTokens.spaceMd),
              IconButton(
                tooltip: AppStrings.orgCopyId,
                icon: const Icon(Icons.copy),
                onPressed: () => _copyId(org.code),
              ),
            ],
          ),
        ),
        const SizedBox(height: DesignTokens.spaceXl),
        OutlinedButton.icon(
          onPressed: () => _pickLogo(org),
          icon: const Icon(Icons.image_outlined),
          label: const Text(AppStrings.orgUploadLogo),
        ),
        const SizedBox(height: DesignTokens.spaceSm),
        Text(
          AppStrings.orgLogoHint,
          style: theme.textTheme.bodySmall?.copyWith(
            color: theme.colorScheme.onSurfaceVariant,
          ),
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: DesignTokens.spaceMd),
        FilledButton.icon(
          onPressed: () => context.go('/'),
          icon: const Icon(Icons.arrow_forward),
          label: const Text(AppStrings.orgGoToDashboard),
        ),
      ],
    );
  }
}
