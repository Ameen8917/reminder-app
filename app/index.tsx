import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../contexts/AuthContext";

export default function RootIndex() {
  const { session, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (session) {
      router.replace("/(app)/settings");
    } else {
      router.replace("/(auth)/login");
    }
  }, [session, isLoading]);

  // Show spinner while checking session
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#1A1714" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F6F1",
    alignItems: "center",
    justifyContent: "center",
  },
});