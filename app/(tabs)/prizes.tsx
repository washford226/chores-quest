import React from 'react';
import { Alert, FlatList, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useHouseholdPrizeProgress, useHouseholdPrizes, usePrizeRedemptions, useRedeemPrize } from '../../lib/queries';
import { useUserStore } from '../../lib/store';

export default function PrizesScreen() {
  const { activeProfile, currentHouseholdId } = useUserStore();
  
  // Theme colors
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const backgroundCard = useThemeColor('backgroundCard');
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const borderColor = useThemeColor('border');
  const successColor = useThemeColor('success');
  const warningColor = useThemeColor('warning');
  const errorColor = useThemeColor('error');

  // Hooks
  const { data: prizes = [], isLoading: prizesLoading } = useHouseholdPrizes(currentHouseholdId);
  const { data: myRedemptions = [], isLoading: redemptionsLoading } = usePrizeRedemptions(currentHouseholdId);
  const { data: householdPrizeProgress = [] } = useHouseholdPrizeProgress(currentHouseholdId || '');
  const redeemPrizeMutation = useRedeemPrize(currentHouseholdId);

  // Get user's prize progress
  const getUserProgressForPrize = (prizeId: string) => {
    const progress = householdPrizeProgress.find(
      (p: any) => p.prize_id === prizeId && p.profile_id === activeProfile?.id
    );
    return progress?.points_accumulated || 0;
  };

  // Filter redemptions for current user
  const myPrizeRedemptions = myRedemptions.filter(redemption => 
    redemption.redeemed_by === activeProfile?.id
  );

  // Check if prize has been redeemed by user
  const getPrizeRedemptionStatus = (prizeId: string) => {
    return myPrizeRedemptions.find(redemption => redemption.prize_id === prizeId);
  };

  // Check if user can afford a prize
  const canAffordPrize = (prize: any) => {
    if (prize.prize_type === 'points') {
      const userProgress = getUserProgressForPrize(prize.id);
      return userProgress >= (prize.points_required || 0);
    }
    // For completion-based prizes, we'd need additional logic
    return true;
  };

  // Check age eligibility
  const isEligibleForPrize = (prize: any) => {
    // For now, assume all kids are eligible
    // In a real app, you'd check age against min_age/max_age
    return true;
  };

  const handleRedeemPrize = async (prize: any) => {
    if (!activeProfile?.id || !currentHouseholdId) {
      Alert.alert('Error', 'Not logged in properly');
      return;
    }

    if (!canAffordPrize(prize)) {
      const userProgress = getUserProgressForPrize(prize.id);
      Alert.alert('Not Enough Points', `You need ${prize.points_required} points to redeem this prize. You have ${userProgress} points.`);
      return;
    }

    Alert.alert(
      'Redeem Prize',
      `Are you sure you want to redeem \"${prize.title}\" for ${prize.points_required} points?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Redeem', 
          onPress: async () => {
            try {
              await redeemPrizeMutation.mutateAsync({
                prizeId: prize.id,
                kidId: activeProfile.id
              });
              
              Alert.alert('Success!', 'Prize redemption request sent to parents for approval!');
            } catch (error) {
              console.error('Error redeeming prize:', error);
              Alert.alert('Error', 'Failed to redeem prize. Please try again.');
            }
          }
        }
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return successColor;
      case 'pending': return warningColor;
      case 'denied': return errorColor;
      case 'delivered': return primaryColor;
      default: return textSecondary;
    }
  };

  const getStatusEmoji = (status: string) => {
    switch (status) {
      case 'approved': return '✅';
      case 'pending': return '⏳';
      case 'denied': return '❌';
      case 'delivered': return '🎉';
      default: return '❓';
    }
  };

  const formatPrizeType = (prize: any) => {
    if (prize.prize_type === 'points') {
      return `${prize.points_required} points`;
    } else {
      if (prize.completion_period === 'custom') {
        return `Complete all chores for ${prize.completion_custom_days} days`;
      }
      return `Complete all chores for the ${prize.completion_period}`;
    }
  };

  const renderPrizeCard = ({ item: prize }: { item: any }) => {
    const userProgress = getUserProgressForPrize(prize.id);
    const canAfford = canAffordPrize(prize);
    const progressPercentage = prize.points_required ? (userProgress / prize.points_required) * 100 : 0;
    const isComplete = canAfford;
    const redemptionStatus = getPrizeRedemptionStatus(prize.id);
    const hasBeenRedeemed = !!redemptionStatus;

    return (
      <ThemedView style={{
        backgroundColor: backgroundCard,
        borderColor: hasBeenRedeemed ? getStatusColor(redemptionStatus.status) : (isComplete ? successColor : borderColor),
        borderWidth: (hasBeenRedeemed || isComplete) ? 2 : 1,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        opacity: hasBeenRedeemed ? 0.8 : 1
      }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <ThemedText style={{ fontSize: 18, fontWeight: 'bold', color: textColor, flex: 1 }}>
                {prize.title}
              </ThemedText>
              {hasBeenRedeemed && (
                <View style={{ 
                  backgroundColor: getStatusColor(redemptionStatus.status), 
                  borderRadius: 8, 
                  paddingHorizontal: 8, 
                  paddingVertical: 4, 
                  marginLeft: 8 
                }}>
                  <ThemedText style={{ color: 'white', fontSize: 10, fontWeight: 'bold' }}>
                    {getStatusEmoji(redemptionStatus.status)} {redemptionStatus.status.toUpperCase()}
                  </ThemedText>
                </View>
              )}
            </View>
            {prize.description && (
              <ThemedText style={{ fontSize: 14, color: textSecondary, marginTop: 4 }}>
                {prize.description}
              </ThemedText>
            )}
            {hasBeenRedeemed && redemptionStatus.redemption_date && (
              <ThemedText style={{ fontSize: 12, color: textSecondary, marginTop: 4, fontStyle: 'italic' }}>
                Redeemed on {new Date(redemptionStatus.redemption_date).toLocaleDateString()}
              </ThemedText>
            )}
          </View>
          {prize.prize_value && (
            <View style={{ backgroundColor: successColor, borderRadius: 8, padding: 8 }}>
              <ThemedText style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
                ${prize.prize_value}
              </ThemedText>
            </View>
          )}
        </View>

        {/* Prize Info and Status */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <View style={{ backgroundColor: prize.target_scope === 'individual' ? primaryColor : '#8b5cf6', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginRight: 8 }}>
                <ThemedText style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
                  {prize.target_scope === 'individual' ? '👤 Individual' : '👥 Group'}
                </ThemedText>
              </View>
              <View style={{ backgroundColor: backgroundCard, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderColor: borderColor }}>
                <ThemedText style={{ fontSize: 10, fontWeight: 'bold', textTransform: 'capitalize', color: textSecondary }}>
                  {prize.prize_category}
                </ThemedText>
              </View>
            </View>
          </View>

          {hasBeenRedeemed ? (
            <View style={{
              backgroundColor: '#f3f4f6',
              borderRadius: 12,
              paddingHorizontal: 16,
              paddingVertical: 8
            }}>
              <ThemedText style={{ color: textSecondary, fontWeight: 'bold', fontSize: 12 }}>
                {redemptionStatus.status === 'approved' ? '✅ Approved' : 
                 redemptionStatus.status === 'pending' ? '⏳ Pending' :
                 redemptionStatus.status === 'delivered' ? '🎉 Delivered' : '❌ Denied'}
              </ThemedText>
            </View>
          ) : isComplete ? (
            <TouchableOpacity
              onPress={() => handleRedeemPrize(prize)}
              disabled={redeemPrizeMutation.isPending}
              style={{
                backgroundColor: successColor,
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 8,
                opacity: redeemPrizeMutation.isPending ? 0.7 : 1
              }}
            >
              <ThemedText style={{ color: 'white', fontWeight: 'bold', fontSize: 12 }}>
                {redeemPrizeMutation.isPending ? 'Redeeming...' : '🎁 Claim Prize!'}
              </ThemedText>
            </TouchableOpacity>
          ) : (
            <View style={{
              backgroundColor: '#f3f4f6',
              borderRadius: 12,
              paddingHorizontal: 16,
              paddingVertical: 8
            }}>
              <ThemedText style={{ color: textSecondary, fontWeight: 'bold', fontSize: 12 }}>
                {Math.round(progressPercentage)}% Complete
              </ThemedText>
            </View>
          )}
        </View>

        {/* Progress Bar for Points-Based Prizes */}
        {prize.prize_type === 'points' && prize.points_required && (
          <View style={{ marginTop: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <ThemedText style={{ fontSize: 14, fontWeight: 'bold', color: textColor }}>Progress</ThemedText>
              <ThemedText style={{ fontSize: 14, fontWeight: 'bold', color: isComplete ? successColor : textColor }}>
                {userProgress}/{prize.points_required} points
              </ThemedText>
            </View>
            <View style={{
              height: 12,
              backgroundColor: '#e0e0e0',
              borderRadius: 6,
              overflow: 'hidden',
              marginBottom: 8
            }}>
              <View style={{
                height: '100%',
                backgroundColor: hasBeenRedeemed ? getStatusColor(redemptionStatus.status) : 
                                (isComplete ? successColor : (progressPercentage > 75 ? warningColor : primaryColor)),
                width: `${Math.min(100, progressPercentage)}%`,
                borderRadius: 6
              }} />
            </View>
            
            {hasBeenRedeemed ? (
              <View style={{ backgroundColor: getStatusColor(redemptionStatus.status) + '20', borderRadius: 8, padding: 8, marginTop: 4 }}>
                <ThemedText style={{ fontSize: 12, color: getStatusColor(redemptionStatus.status), textAlign: 'center', fontWeight: 'bold' }}>
                  {redemptionStatus.status === 'approved' ? '✅ Prize approved by parents!' :
                   redemptionStatus.status === 'pending' ? '⏳ Waiting for parent approval...' :
                   redemptionStatus.status === 'delivered' ? '🎉 Prize delivered! Enjoy!' : '❌ Prize request was denied'}
                </ThemedText>
                {redemptionStatus.notes && (
                  <ThemedText style={{ fontSize: 11, color: textSecondary, textAlign: 'center', marginTop: 4, fontStyle: 'italic' }}>
                    Note: {redemptionStatus.notes}
                  </ThemedText>
                )}
              </View>
            ) : isComplete ? (
              <View style={{ backgroundColor: successColor + '20', borderRadius: 8, padding: 8, marginTop: 4 }}>
                <ThemedText style={{ fontSize: 12, color: successColor, textAlign: 'center', fontWeight: 'bold' }}>
                  🎉 Prize Complete! Ready to claim!
                </ThemedText>
              </View>
            ) : (
              <View style={{ backgroundColor: primaryColor + '20', borderRadius: 8, padding: 8, marginTop: 4 }}>
                <ThemedText style={{ fontSize: 12, color: primaryColor, textAlign: 'center', fontWeight: 'bold' }}>
                  🏆 Keep going! {prize.points_required - userProgress} more points needed
                </ThemedText>
              </View>
            )}
          </View>
        )}
      </ThemedView>
    );
  };

  const renderRedemptionCard = ({ item: redemption }: { item: any }) => (
    <ThemedView style={{
      backgroundColor: backgroundCard,
      borderColor: borderColor,
      borderWidth: 1,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12
    }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <ThemedText style={{ fontSize: 16, fontWeight: 'bold', color: textColor }}>
            {redemption.prize?.title}
          </ThemedText>
          <ThemedText style={{ fontSize: 12, color: textSecondary, marginTop: 2 }}>
            Redeemed on {new Date(redemption.redemption_date).toLocaleDateString()}
          </ThemedText>
        </View>
        <View style={{ 
          backgroundColor: getStatusColor(redemption.status), 
          borderRadius: 12, 
          paddingHorizontal: 8, 
          paddingVertical: 4 
        }}>
          <ThemedText style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>
            {getStatusEmoji(redemption.status)} {redemption.status.toUpperCase()}
          </ThemedText>
        </View>
      </View>
      
      {redemption.points_spent && (
        <ThemedText style={{ fontSize: 12, color: textSecondary, marginTop: 8 }}>
          Points spent: {redemption.points_spent}
        </ThemedText>
      )}
      
      {redemption.notes && (
        <ThemedText style={{ fontSize: 12, color: textSecondary, marginTop: 4, fontStyle: 'italic' }}>
          Note: {redemption.notes}
        </ThemedText>
      )}
    </ThemedView>
  );

  return (
    <ThemedBackground>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }}>
        {/* Header */}
        <View style={{ padding: 16 }}>
          <ThemedText style={{ fontSize: 28, fontWeight: 'bold', textAlign: 'center', color: textColor }}>
            🎯 My Prize Progress
          </ThemedText>
          <ThemedText style={{ fontSize: 14, textAlign: 'center', color: textSecondary, marginTop: 4 }}>
            Track your progress towards earning prizes!
          </ThemedText>
        </View>

        {/* Content */}
        <View style={{ flex: 1, paddingHorizontal: 16 }}>
          {prizesLoading ? (
            <ThemedView style={{ padding: 40, alignItems: 'center', borderRadius: 16 }}>
              <ThemedText style={{ color: textSecondary }}>Loading prizes...</ThemedText>
            </ThemedView>
          ) : prizes.length === 0 ? (
            <ThemedView style={{ padding: 40, alignItems: 'center', borderRadius: 16 }}>
              <ThemedText style={{ fontSize: 48, marginBottom: 16 }}>🎯</ThemedText>
              <ThemedText style={{ color: textColor, textAlign: 'center', fontSize: 16, fontWeight: 'bold', marginBottom: 8 }}>
                No Prizes Yet
              </ThemedText>
              <ThemedText style={{ color: textSecondary, textAlign: 'center' }}>
                Ask your parents to create some prizes for you to work towards!
              </ThemedText>
            </ThemedView>
          ) : (
            <FlatList
              data={prizes}
              renderItem={renderPrizeCard}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 100 }}
            />
          )}
        </View>
      </SafeAreaView>
    </ThemedBackground>
  );
}