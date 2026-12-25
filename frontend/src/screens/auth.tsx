import { router } from 'expo-router';
import { useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';
import { typography } from '@/theme/typography';

type InputRef = ComponentRef<typeof TextInput>;
const MIN_PASSWORD = 10; // the API enforces the same rule

export function SignInScreen() {
  return <AuthForm mode="sign-in" />;
}

export function RegisterScreen() {
  return <AuthForm mode="register" />;
}

function AuthForm({ mode }: { mode: 'sign-in' | 'register' }) {
  const registering = mode === 'register';
  const insets = useSafeAreaInsets();
  const session = useSession();
  const emailRef = useRef<InputRef>(null);
  const passwordRef = useRef<InputRef>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const edit = (set: (value: string) => void) => (value: string) => {
    set(value);
    if (Object.keys(errors).length) setErrors({});
  };

  const submit = async () => {
    const problems: Record<string, string> = {};
    if (registering && !name.trim()) problems.name = 'Enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) problems.email = 'Enter a valid email address.';
    if (registering && password.length < MIN_PASSWORD) problems.password = `Use at least ${MIN_PASSWORD} characters.`;
    if (!password) problems.password = 'Enter your password.';
    setErrors(problems);
    if (Object.keys(problems).length) return;

    setBusy(true);
    try {
      const credentials = { email: email.trim(), password };
      await (registering ? session.register({ name: name.trim(), ...credentials }) : session.signIn(credentials));
      // Success: the root layout swaps to the app by itself
    } catch (error) {
      const known = error instanceof ApiError ? error : null;
      setErrors(
        known && Object.keys(known.fields).length ? known.fields : { form: known?.message ?? 'Something went wrong. Please try again.' },
      );
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" enabled={process.env.EXPO_OS === 'android'} style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        automaticallyAdjustKeyboardInsets
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap: spacing.lg,
          paddingHorizontal: spacing['2xl'],
          paddingTop: registering ? spacing.lg : 72 + (process.env.EXPO_OS === 'android' ? insets.top : 0), // iOS adds its own inset
          paddingBottom: insets.bottom + spacing['2xl'],
        }}
      >
        {!registering && <Icon name="dumbbell" size={40} color="primary" />}
        <AppText accessibilityRole="header" variant="screenTitle">{registering ? 'Create your account' : 'Workout Log'}</AppText>
        <AppText color="textSecondary">
          {registering ? 'Your workouts are saved to your account.' : 'Sign in to see your workouts.'}
        </AppText>

        {registering && (
          <Field
            label="Name"
            error={errors.name}
            value={name}
            onChangeText={edit(setName)}
            autoComplete="name"
            textContentType="name"
            maxLength={60}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
          />
        )}
        <Field
          ref={emailRef}
          label="Email"
          error={errors.email}
          value={email}
          onChangeText={edit(setEmail)}
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="username"
          maxLength={254}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <Field
          ref={passwordRef}
          label="Password"
          error={errors.password}
          hint={registering ? `At least ${MIN_PASSWORD} characters` : undefined}
          value={password}
          onChangeText={edit(setPassword)}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={registering ? 'new-password' : 'current-password'}
          textContentType={registering ? 'newPassword' : 'password'}
          maxLength={128}
          returnKeyType="go"
          onSubmitEditing={submit}
        />

        {errors.form && <AppText accessibilityLiveRegion="polite" variant="bodyMuted" color="dangerText">{errors.form}</AppText>}
        <View style={{ gap: spacing.sm, paddingTop: spacing.sm }}>
          <Button title={registering ? 'Create account' : 'Sign in'} loading={busy} onPress={submit} />
          {!registering && <Button variant="text" title="Create an account" disabled={busy} onPress={() => router.push('/register')} />}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, error, hint, ref, ...props }: TextInputProps & { label: string; error?: string; hint?: string; ref?: Ref<InputRef> }) {
  const { colors, scheme } = useTheme();
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<InputRef>(null);
  useImperativeHandle(ref, () => inputRef.current as InputRef);
  const note = error ?? hint;

  return (
    <View style={{ gap: spacing.xs }}>
      {/* Tapping the label focuses the field; screen readers get the label from the field itself */}
      <AppText accessible={false} importantForAccessibility="no" variant="button" color="textSecondary" onPress={() => inputRef.current?.focus()}>
        {label}
      </AppText>
      <TextInput
        {...props}
        ref={inputRef}
        accessibilityLabel={label}
        accessibilityHint={note}
        selectionColor={colors.primary}
        keyboardAppearance={scheme}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          typography.body,
          {
            lineHeight: undefined, // pushes text off centre in an iOS TextInput
            minHeight: 52,
            paddingHorizontal: spacing.lg,
            borderRadius: radii.setRow,
            borderCurve: 'continuous',
            borderWidth: 2,
            borderColor: error ? colors.danger : focused ? colors.primary : colors.surface,
            backgroundColor: colors.surface,
            color: colors.textPrimary,
          },
        ]}
      />
      {note && <AppText variant="bodyMuted" color={error ? 'dangerText' : 'textMuted'}>{note}</AppText>}
    </View>
  );
}
