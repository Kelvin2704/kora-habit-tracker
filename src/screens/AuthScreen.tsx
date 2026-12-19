import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChevronLeft, Eye, EyeOff, LogIn, ShieldCheck } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import {
  FONTS,
  getGlassCardStyle,
  getOutlinedBrandStyle,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { GOOGLE_CLIENT_ID } from '../lib/supabase';
import { SegmentedControl } from '../components/SegmentedControl';
import { KoraLogo } from '../components/KoraLogo';
import { AuthVisualBanner } from '../components/KoraArtwork';

interface AuthScreenProps {
  onBack: () => void;
}

interface GoogleGsiApi {
  accounts?: {
    id?: {
      initialize: (cfg: {
        client_id: string;
        callback: (res: { credential?: string }) => void;
        nonce?: string;
        use_fedcm_for_prompt?: boolean;
      }) => void;
      renderButton: (
        parent: HTMLElement,
        options: Record<string, string | number>
      ) => void;
    };
  };
}

async function generateNoncePair(): Promise<{ raw: string; hashed: string }> {
  const bytes = new Uint8Array(24);
  window.crypto.getRandomValues(bytes);
  const raw = btoa(String.fromCharCode(...bytes));
  const encoded = new TextEncoder().encode(raw);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);
  const hashed = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return { raw, hashed };
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onBack }) => {
  const {
    state,
    theme,
    signInGoogle,
    signInGoogleToken,
    signInEmail,
    signUpEmail,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);
  const glassCard = getGlassCardStyle(theme);
  const [containerWidth, setContainerWidth] = useState(0);
  const isWide = containerWidth >= 680;
  const gisBtnWidth = Math.min(
    300,
    Math.max(220, Math.round((isWide ? containerWidth / 2 : containerWidth || 320) - 68))
  );

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'error' | 'info';
    text: string;
  } | null>(null);
  const [gisReady, setGisReady] = useState(false);
  const gisHostRef = useRef<HTMLDivElement | null>(null);
  const nonceRef = useRef<string>('');

  // Load Google Identity Services directly on our own domain when GOOGLE_CLIENT_ID is set
  useEffect(() => {
    if (Platform.OS !== 'web' || !GOOGLE_CLIENT_ID || typeof document === 'undefined') {
      return;
    }
    let cancelled = false;

    const mountGis = async () => {
      const g = (window as unknown as { google?: GoogleGsiApi }).google;
      const hostEl = gisHostRef.current;
      if (!g?.accounts?.id || !hostEl) return;

      const { raw, hashed } = await generateNoncePair();
      if (cancelled) return;
      nonceRef.current = raw;

      g.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce: hashed,
        use_fedcm_for_prompt: true,
        callback: async (res) => {
          if (!res.credential) return;
          setFeedback(null);
          setLoading(true);
          const out = await signInGoogleToken(res.credential, nonceRef.current);
          setLoading(false);
          if (out.error) {
            setFeedback({ kind: 'error', text: out.error });
          } else {
            onBack();
          }
        },
      });

      hostEl.innerHTML = '';
      g.accounts.id.renderButton(hostEl, {
        type: 'standard',
        theme: theme.isDark ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'pill',
        text: mode === 'signup' ? 'signup_with' : 'continue_with',
        locale: lang === 'vi' ? 'vi' : 'en',
        width: gisBtnWidth,
      });
      setGisReady(true);
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if ((window as unknown as { google?: GoogleGsiApi }).google?.accounts?.id) {
      mountGis();
    } else if (existingScript) {
      existingScript.addEventListener('load', mountGis);
      return () => {
        cancelled = true;
        existingScript.removeEventListener('load', mountGis);
      };
    } else {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        mountGis();
      };
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, [GOOGLE_CLIENT_ID, lang, mode, theme.isDark, gisBtnWidth, signInGoogleToken, onBack]);

  const handleEmailSubmit = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || password.length < 6) {
      setFeedback({
        kind: 'error',
        text: `${dict.authEmailPlaceholder.replace('...', '')} & ${dict.authPasswordPlaceholder.replace('...', '')}`,
      });
      return;
    }
    setFeedback(null);
    setLoading(true);
    if (mode === 'signin') {
      const res = await signInEmail(cleanEmail, password);
      setLoading(false);
      if (res.error) {
        setFeedback({ kind: 'error', text: res.error });
      } else {
        onBack();
      }
    } else {
      const res = await signUpEmail(cleanEmail, password, name);
      setLoading(false);
      if (res.error) {
        setFeedback({ kind: 'error', text: res.error });
      } else if (res.needsConfirmation) {
        setFeedback({
          kind: 'info',
          text: dict.authCheckEmailNotice(cleanEmail),
        });
      } else {
        onBack();
      }
    }
  };

  const handleFallbackGoogle = async () => {
    setFeedback(null);
    setLoading(true);
    const res = await signInGoogle();
    setLoading(false);
    if (res.error) {
      setFeedback({ kind: 'error', text: res.error });
    }
  };

  const visualBanner = (
    <AuthVisualBanner
      compact={!isWide}
      badgeText={dict.authVisualBadge}
      title={dict.authVisualTitle}
      subtitle={dict.authVisualSub}
      steps={[dict.authVisualStep1, dict.authVisualStep2, dict.authVisualStep3]}
    />
  );

  const authFormContent = (
    <>
      <View style={styles.hero}>
        <KoraLogo size={40} />
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {mode === 'signin' ? dict.authScreenTitleSignIn : dict.authScreenTitleSignUp}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {mode === 'signin' ? dict.authScreenSubSignIn : dict.authScreenSubSignUp}
        </Text>
      </View>

      <SegmentedControl<'signin' | 'signup'>
        theme={theme}
        value={mode}
        onChange={(nextMode) => {
          setMode(nextMode);
          setFeedback(null);
        }}
        options={[
          { value: 'signin', label: dict.authSignInTab },
          { value: 'signup', label: dict.authSignUpTab },
        ]}
      />

      {mode === 'signup' && (
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={dict.authNamePlaceholder}
          placeholderTextColor={theme.textSecondary}
          maxLength={32}
          style={[
            styles.input,
            {
              backgroundColor: theme.surfaceSubtle,
              color: theme.textPrimary,
            },
          ]}
        />
      )}

      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder={dict.authEmailPlaceholder}
        placeholderTextColor={theme.textSecondary}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        style={[
          styles.input,
          {
            backgroundColor: theme.surfaceSubtle,
            color: theme.textPrimary,
          },
        ]}
      />

      <View
        style={[
          styles.passwordWrap,
          { backgroundColor: theme.surfaceSubtle },
        ]}
      >
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder={dict.authPasswordPlaceholder}
          placeholderTextColor={theme.textSecondary}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          onSubmitEditing={handleEmailSubmit}
          style={[
            styles.passwordInput,
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
            { color: theme.textPrimary },
          ]}
        />
        <Pressable
          onPress={() => setShowPassword((prev) => !prev)}
          hitSlop={8}
          accessibilityRole="button"
          style={[
            styles.eyeBtn,
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
          ]}
        >
          {showPassword ? (
            <EyeOff size={18} color={theme.textSecondary} strokeWidth={2} />
          ) : (
            <Eye size={18} color={theme.textSecondary} strokeWidth={2} />
          )}
        </Pressable>
      </View>

      {feedback && (
        <Text
          style={[
            styles.feedbackText,
            { color: feedback.kind === 'error' ? theme.danger : theme.brand },
          ]}
        >
          {feedback.text}
        </Text>
      )}

      <Pressable
        accessibilityRole="button"
        disabled={loading}
        onPress={handleEmailSubmit}
        style={({ pressed }) => [
          WEB_EASE_TRANSITION,
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
          { opacity: loading ? 0.65 : pressed ? 0.88 : 1 },
        ]}
      >
        <LinearGradient
          colors={['#E45735', '#F97316']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.primaryBtn}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <LogIn size={16} color="#FFFFFF" strokeWidth={2.3} />
              <Text style={styles.primaryText}>
                {mode === 'signin'
                  ? dict.authSubmitSignIn
                  : dict.authSubmitSignUp}
              </Text>
            </>
          )}
        </LinearGradient>
      </Pressable>

      {/* Divider */}
      <View style={styles.dividerRow}>
        <View style={[styles.dividerLine, { backgroundColor: theme.surfaceSubtle }]} />
        <Text style={[styles.dividerLabel, { color: theme.textSecondary }]}>
          {dict.authOrDivider}
        </Text>
        <View style={[styles.dividerLine, { backgroundColor: theme.surfaceSubtle }]} />
      </View>

      {/* Google Sign-In: Native GIS on own origin when GOOGLE_CLIENT_ID is set, OAuth fallback otherwise */}
      {Platform.OS === 'web' && GOOGLE_CLIENT_ID ? (
        <View style={styles.gisContainer}>
          {React.createElement('div', {
            ref: (el: HTMLDivElement | null) => {
              gisHostRef.current = el;
            },
            style: {
              display: 'flex',
              justifyContent: 'center',
              width: '100%',
            },
          })}
          {!gisReady && (
            <ActivityIndicator size="small" color={theme.brand} />
          )}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={handleFallbackGoogle}
          style={({ pressed }) => [
            styles.googleBtn,
            WEB_EASE_TRANSITION,
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
            getOutlinedBrandStyle(theme),
            { opacity: loading ? 0.65 : pressed ? 0.78 : 1 },
          ]}
        >
          <Text style={[styles.googleBtnText, { color: theme.brand }]}>
            {dict.promptPrimaryCta}
          </Text>
        </Pressable>
      )}
    </>
  );

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0 && Math.abs(w - containerWidth) > 8) {
            setContainerWidth(w);
          }
        }}
        style={[
          styles.outerShell,
          { maxWidth: isWide ? 880 : 460 },
        ]}
      >
        <Pressable
          onPress={onBack}
          style={({ pressed }) => [
            styles.backLink,
            WEB_EASE_TRANSITION,
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
            { opacity: pressed ? 0.65 : 1 },
          ]}
        >
          <ChevronLeft size={18} color={theme.brand} strokeWidth={2.3} />
          <Text style={[styles.backLinkText, { color: theme.brand }]}>
            {dict.backToAccount}
          </Text>
        </Pressable>

        {isWide ? (
          <View
            style={[
              styles.splitShell,
              { backgroundColor: theme.card },
              !theme.isDark && !theme.isGlass && styles.cardShadow,
              glassCard,
            ]}
          >
            <View style={styles.splitLeftCol}>{visualBanner}</View>
            <View style={styles.splitRightCol}>{authFormContent}</View>
          </View>
        ) : (
          <View style={styles.mobileStack}>
            {visualBanner}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.card },
                !theme.isDark && !theme.isGlass && styles.cardShadow,
                glassCard,
              ]}
            >
              {authFormContent}
            </View>
          </View>
        )}

        <View style={styles.noteRow}>
          <ShieldCheck size={15} color={theme.brand} strokeWidth={2.1} />
          <Text style={[styles.noteText, { color: theme.textSecondary }]}>
            {dict.authLocalKeepNote}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  outerShell: {
    width: '100%',
    alignSelf: 'center',
    gap: 14,
  },
  mobileStack: {
    gap: 14,
  },
  splitShell: {
    flexDirection: 'row',
    borderRadius: 24,
    padding: 12,
    gap: 12,
    overflow: 'hidden',
  },
  splitLeftCol: {
    flex: 1.04,
    minHeight: 460,
  },
  splitRightCol: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 18,
    justifyContent: 'center',
    gap: 12,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingVertical: 4,
  },
  backLinkText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  hero: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 21,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    maxWidth: 320,
  },
  card: {
    borderRadius: RADII.card,
    padding: 16,
    gap: 12,
  },
  cardShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  input: {
    height: 46,
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    fontFamily: FONTS.medium,
    fontSize: 14.5,
  },
  passwordWrap: {
    height: 46,
    borderRadius: RADII.input,
    paddingLeft: 14,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    paddingRight: 6,
    fontFamily: FONTS.medium,
    fontSize: 14.5,
  },
  eyeBtn: {
    padding: 6,
    flexShrink: 0,
  },
  feedbackText: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
  },
  primaryBtn: {
    height: 46,
    borderRadius: RADII.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerLabel: {
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  gisContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    width: '100%',
    maxWidth: '100%',
    overflow: 'hidden',
  },
  gisHost: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBtn: {
    height: 44,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 6,
  },
  noteText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
