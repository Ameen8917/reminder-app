import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Platform, KeyboardAvoidingView,
  ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { registerUser } from "../../db/userQueries";
import { useAuth } from "../../contexts/AuthContext";

export default function RegisterScreen() {
  const router = useRouter();
  const { signIn } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert("Missing fields", "Please fill in all fields.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Weak password", "Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      Alert.alert("Password mismatch", "Passwords don't match.");
      return;
    }

    setLoading(true);
    try {
      const { success, error, user } = await registerUser(name, email, password);
      if (!success || !user) {
        Alert.alert("Registration Failed", error);
        return;
      }
      await signIn({
        userId: user.id,
        name: user.name,
        email: user.email,
        avatarColor: user.avatar_color,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Start tracking your reminders</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Field label="Your name">
            <TextInput
              style={styles.input}
              placeholder="e.g. Ahmed"
              placeholderTextColor="#B0A898"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
          </Field>

          <Field label="Email">
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#B0A898"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Field>

          <Field label="Password">
            <View style={styles.passwordWrap}>
              <TextInput
                style={[styles.input, styles.passwordInput]}
                placeholder="Min 6 characters"
                placeholderTextColor="#B0A898"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Text style={styles.eyeText}>{showPassword ? "Hide" : "Show"}</Text>
              </TouchableOpacity>
            </View>
          </Field>

          <Field label="Confirm password">
            <TextInput
              style={[
                styles.input,
                confirm.length > 0 && confirm !== password && styles.inputError,
              ]}
              placeholder="Repeat your password"
              placeholderTextColor="#B0A898"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            {confirm.length > 0 && confirm !== password && (
              <Text style={styles.errorText}>Passwords don't match</Text>
            )}
          </Field>

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.btnText}>Create Account</Text>
            }
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.replace("/(auth)/login")}>
            <Text style={styles.link}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: "#F8F6F1" },
  content: {
    paddingHorizontal: 28,
    paddingTop: Platform.OS === "ios" ? 60 : 48,
    paddingBottom: 40,
  },
  backBtn: { marginBottom: 24 },
  backText: { fontSize: 15, color: "#8C7E6E", fontWeight: "500" },
  header: { marginBottom: 36 },
  title: { fontSize: 30, fontWeight: "700", color: "#1A1714", letterSpacing: -0.5 },
  subtitle: { fontSize: 15, color: "#8C7E6E", marginTop: 4 },

  form: { gap: 20, marginBottom: 32 },
  field: { gap: 8 },
  label: {
    fontSize: 12, fontWeight: "600", color: "#8C7E6E",
    textTransform: "uppercase", letterSpacing: 1,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: "#1A1714",
    borderWidth: 1,
    borderColor: "#E8E2D9",
  },
  inputError: { borderColor: "#C0392B" },
  errorText: { fontSize: 12, color: "#C0392B", marginTop: 4 },
  passwordWrap: { position: "relative" },
  passwordInput: { paddingRight: 70 },
  eyeBtn: {
    position: "absolute", right: 16,
    top: 0, bottom: 0, justifyContent: "center",
  },
  eyeText: { fontSize: 13, color: "#8C7E6E", fontWeight: "600" },

  btn: {
    backgroundColor: "#1A1714",
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: "center",
    marginTop: 8,
  },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },

  footer: { flexDirection: "row", justifyContent: "center" },
  footerText: { fontSize: 14, color: "#8C7E6E" },
  link: { fontSize: 14, color: "#1A1714", fontWeight: "700" },
});