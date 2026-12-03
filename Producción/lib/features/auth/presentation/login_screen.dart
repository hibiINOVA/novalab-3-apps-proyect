import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/i18n/app_strings.dart';
import '../../../core/theme/design_tokens.dart';
import '../auth_providers.dart';
import '../auth_state.dart';
import '../data/auth_token_store.dart';
import 'terms_modal.dart';

/// Pantalla de inicio de sesión (P-01) con estética de terminal industrial.
class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;
  bool _termsAccepted = false;
  bool _termsLoading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        ref.read(authControllerProvider.notifier).clearError();
      }
    });
    _loadTermsAccepted();
  }

  Future<void> _loadTermsAccepted() async {
    try {
      final accepted = await ref
          .read(authTokenStoreProvider)
          .readTermsAccepted();
      if (mounted) setState(() => _termsAccepted = accepted);
    } finally {
      if (mounted) setState(() => _termsLoading = false);
    }
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    if (!_termsAccepted) {
      setState(() {});
      return;
    }
    FocusScope.of(context).unfocus();
    final ok = await ref
        .read(authControllerProvider.notifier)
        .signIn(
          email: _emailController.text.trim(),
          password: _passwordController.text,
        );
    if (ok && mounted) {
      await ref.read(authTokenStoreProvider).saveTermsAccepted(true);
      setState(() => _termsAccepted = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final status = ref.watch(
      authControllerProvider.select((state) => state.status),
    );
    final errorMessage = ref.watch(
      authControllerProvider.select((state) => state.errorMessage),
    );
    final isSubmitting = status == AuthStatus.authenticating;

    return Scaffold(
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(DesignTokens.spaceLg),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 400),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  Row(
                    children: <Widget>[
                      Container(
                        width: 10,
                        height: 28,
                        color: DesignTokens.neonMint,
                      ),
                      const SizedBox(width: DesignTokens.spaceSm),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Text(
                              'SYS.AUTH',
                              style: const TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.16,
                                color: DesignTokens.textMuted,
                                fontFamily: 'monospace',
                              ),
                            ),
                            Text(
                              AppStrings.appTitle,
                              style: const TextStyle(
                                fontSize: 22,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.04,
                                color: DesignTokens.textPrimary,
                              ),
                            ),
                            const SizedBox(height: DesignTokens.spaceXs),
                            Text(
                              AppStrings.appSubtitle,
                              style: const TextStyle(
                                fontSize: 13,
                                color: DesignTokens.textMuted,
                                height: 1.4,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: DesignTokens.spaceXl),
                  TextFormField(
                    controller: _emailController,
                    keyboardType: TextInputType.emailAddress,
                    autofillHints: const <String>[AutofillHints.email],
                    enabled: !isSubmitting,
                    decoration: const InputDecoration(
                      labelText: AppStrings.loginEmail,
                      prefixIcon: Icon(Icons.alternate_email),
                    ),
                    validator: (value) {
                      final text = value?.trim() ?? '';
                      if (text.isEmpty) {
                        return AppStrings.loginRequiredField;
                      }
                      if (!text.contains('@')) {
                        return AppStrings.loginInvalidEmail;
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: DesignTokens.spaceMd),
                  TextFormField(
                    controller: _passwordController,
                    obscureText: _obscurePassword,
                    enabled: !isSubmitting,
                    onFieldSubmitted: (_) => _submit(),
                    decoration: InputDecoration(
                      labelText: AppStrings.loginPassword,
                      prefixIcon: const Icon(Icons.lock_outline),
                      suffixIcon: IconButton(
                        tooltip: _obscurePassword
                            ? AppStrings.loginShowPassword
                            : AppStrings.loginHidePassword,
                        icon: Icon(
                          _obscurePassword
                              ? Icons.visibility_outlined
                              : Icons.visibility_off_outlined,
                        ),
                        onPressed: () => setState(
                          () => _obscurePassword = !_obscurePassword,
                        ),
                      ),
                    ),
                    validator: (value) => (value == null || value.isEmpty)
                        ? AppStrings.loginRequiredField
                        : null,
                  ),
                  const SizedBox(height: DesignTokens.spaceLg),
                  if (_termsLoading)
                    const Center(
                      child: SizedBox(
                        height: 20,
                        width: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    )
                  else ...<Widget>[
                    if (errorMessage != null) ...<Widget>[
                      Container(
                        padding: const EdgeInsets.all(DesignTokens.spaceSm),
                        decoration: BoxDecoration(
                          color: DesignTokens.neonCrimson.withValues(
                            alpha: 0.1,
                          ),
                          border: Border.all(
                            color: DesignTokens.neonCrimson.withValues(
                              alpha: 0.4,
                            ),
                            width: 1,
                          ),
                          borderRadius: BorderRadius.circular(
                            DesignTokens.radiusSm,
                          ),
                        ),
                        child: Text(
                          errorMessage,
                          key: const Key('login-error'),
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            color: DesignTokens.neonCrimson,
                            fontSize: 12,
                            fontFamily: 'monospace',
                          ),
                        ),
                      ),
                      const SizedBox(height: DesignTokens.spaceMd),
                    ],
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Checkbox(
                          value: _termsAccepted,
                          onChanged: isSubmitting
                              ? null
                              : (value) => setState(
                                  () => _termsAccepted = value ?? false,
                                ),
                          activeColor: DesignTokens.neonMint,
                          checkColor: DesignTokens.bgVoid,
                          side: const BorderSide(
                            color: DesignTokens.borderDim,
                            width: 1,
                          ),
                        ),
                        const SizedBox(width: DesignTokens.spaceXs),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: <Widget>[
                              Text(
                                AppStrings.termsAcceptCheckbox,
                                style: const TextStyle(fontSize: 12),
                              ),
                              const SizedBox(height: DesignTokens.spaceXs),
                              GestureDetector(
                                onTap: () => showDialog<void>(
                                  context: context,
                                  builder: (_) => const TermsModal(),
                                ),
                                child: Text(
                                  AppStrings.termsReadLink,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Theme.of(
                                      context,
                                    ).colorScheme.primary,
                                    decoration: TextDecoration.underline,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    if (!_termsAccepted && !_termsLoading)
                      Padding(
                        padding: const EdgeInsets.only(
                          top: DesignTokens.spaceXs,
                        ),
                        child: Text(
                          AppStrings.termsRequired,
                          style: const TextStyle(
                            fontSize: 11,
                            color: DesignTokens.neonCrimson,
                            fontFamily: 'monospace',
                          ),
                        ),
                      ),
                    const SizedBox(height: DesignTokens.spaceMd),
                    FilledButton(
                      onPressed: isSubmitting || !_termsAccepted
                          ? null
                          : _submit,
                      child: isSubmitting
                          ? const SizedBox(
                              height: 20,
                              width: 20,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Text(AppStrings.loginSubmit),
                    ),
                    const SizedBox(height: DesignTokens.spaceMd),
                    TextButton(
                      key: const Key('go-to-register'),
                      onPressed: isSubmitting
                          ? null
                          : () => context.go('/register'),
                      child: const Text(AppStrings.loginGoToRegister),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
