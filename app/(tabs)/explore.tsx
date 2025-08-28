import { ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useAuthStore, useUserStore } from '../../lib/store';
import { useUserHouseholds } from '../../lib/queries';

export default function ExploreScreen() {
  const { isAuthenticated, userId } = useAuthStore();
  const { activeMember, householdMembers } = useUserStore();
  const { data: userHouseholds } = useUserHouseholds();

  if (!isAuthenticated) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title" style={styles.title}>
          Chores Quest Explorer
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          Sign in to explore your households and chores!
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText type="title" style={styles.title}>
          Explore Your Quest
        </ThemedText>

        {/* Current Status */}
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Your Status
          </ThemedText>
          
          {activeMember ? (
            <ThemedView style={styles.statusCard}>
              <ThemedText type="defaultSemiBold">
                Active Character: {activeMember.display_name}
              </ThemedText>
              <ThemedText style={styles.statusDetail}>
                Role: {activeMember.role}
              </ThemedText>
              <ThemedText style={styles.statusDetail}>
                Household ID: {activeMember.household_id}
              </ThemedText>
            </ThemedView>
          ) : (
            <ThemedText>No active character selected</ThemedText>
          )}
        </ThemedView>

        {/* Household Summary */}
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Your Households
          </ThemedText>
          
          {userHouseholds && userHouseholds.length > 0 ? (
            userHouseholds.map((member) => (
              <ThemedView key={member.id} style={styles.householdCard}>
                <ThemedText type="defaultSemiBold">
                  {member.households?.name || 'Unknown Household'}
                </ThemedText>
                <ThemedText style={styles.householdDetail}>
                  Playing as: {member.display_name}
                </ThemedText>
                <ThemedText style={styles.householdDetail}>
                  Role: {member.role}
                </ThemedText>
                <ThemedText style={styles.inviteCode}>
                  Invite Code: {member.households?.invite_code}
                </ThemedText>
              </ThemedView>
            ))
          ) : (
            <ThemedText>No households found</ThemedText>
          )}
        </ThemedView>

        {/* Coming Soon Features */}
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Coming Soon
          </ThemedText>
          
          <ThemedView style={styles.featureCard}>
            <ThemedText type="defaultSemiBold">🎯 Chore Management</ThemedText>
            <ThemedText style={styles.featureDesc}>
              Create, assign, and track chores for your household
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.featureCard}>
            <ThemedText type="defaultSemiBold">⭐ XP & Progression</ThemedText>
            <ThemedText style={styles.featureDesc}>
              Earn XP for completing chores and unlock rewards
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.featureCard}>
            <ThemedText type="defaultSemiBold">📸 Photo Verification</ThemedText>
            <ThemedText style={styles.featureDesc}>
              Take photos to prove chore completion
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.featureCard}>
            <ThemedText type="defaultSemiBold">🏆 Rewards System</ThemedText>
            <ThemedText style={styles.featureDesc}>
              Redeem XP for real-world rewards set by parents
            </ThemedText>
          </ThemedView>
        </ThemedView>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 20,
    opacity: 0.7,
  },
  section: {
    marginBottom: 30,
    padding: 15,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  sectionTitle: {
    marginBottom: 15,
  },
  statusCard: {
    padding: 15,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.3)',
  },
  statusDetail: {
    fontSize: 14,
    opacity: 0.8,
    marginTop: 2,
  },
  householdCard: {
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  householdDetail: {
    fontSize: 12,
    opacity: 0.8,
    marginTop: 2,
  },
  inviteCode: {
    fontSize: 11,
    opacity: 0.6,
    marginTop: 5,
    fontFamily: 'monospace',
  },
  featureCard: {
    padding: 12,
    marginBottom: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  featureDesc: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 3,
  },
});
