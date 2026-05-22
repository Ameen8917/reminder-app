import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Platform, KeyboardAvoidingView,
  ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { loginUser } from "../../db/userQueries";
import { useAuth } from "../../contexts/AuthContext";

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing fields", "Please enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const { success, error, user } = await loginUser(email, password);
      if (!success || !user) {
        Alert.alert("Login Failed", error);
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
        {/* Logo area */}
        <View style={styles.logoArea}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoIcon}>🔔</Text>
          </View>
          <Text style={styles.appName}>Reminder</Text>
          <Text style={styles.tagline}>Welcome back</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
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
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={[styles.input, styles.passwordInput]}
                placeholder="Your password"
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
          </View>

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.btnText}>Sign In</Text>
            }
          </TouchableOpacity>
        </View>

        {/* Register link */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => router.push("/(auth)/register")}>
            <Text style={styles.link}>Create one</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: "#F8F6F1" },
  content: {
    paddingHorizontal: 28,
    paddingTop: Platform.OS === "ios" ? 80 : 60,
    paddingBottom: 40,
  },
  logoArea: { alignItems: "center", marginBottom: 48 },
  logoCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: "#1A1714",
    alignItems: "center", justifyContent: "center",
    marginBottom: 16,
  },
  logoIcon: { fontSize: 32 },
  appName: {
    fontSize: 28, fontWeight: "700", color: "#1A1714", letterSpacing: -0.5,
  },
  tagline: { fontSize: 15, color: "#8C7E6E", marginTop: 4 },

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