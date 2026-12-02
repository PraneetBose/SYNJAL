import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SynjalAiChatView } from './SynjalAiChatView';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface FluidAiChatModalProps {
  visible: boolean;
  onClose: () => void;
}

export const FluidAiChatModal: React.FC<FluidAiChatModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const animProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      animProgress.setValue(0);
      Animated.spring(animProgress, {
        toValue: 1,
        tension: 65,
        friction: 9,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, animProgress]);

  const handleAnimatedClose = () => {
    Animated.timing(animProgress, {
      toValue: 0,
      duration: 190,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  };

  const backdropOpacity = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.48],
  });

  const translateY = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_HEIGHT * 0.45, 0],
  });

  const translateX = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [110, 0],
  });

  const scale = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  const opacity = animProgress.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 0.85, 1],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleAnimatedClose}
    >
      <View style={styles.root}>
        <TouchableWithoutFeedback onPress={handleAnimatedClose}>
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.sheet,
            {
              marginTop: Math.max(insets.top, 28) + 12,
              opacity,
              transform: [{ translateX }, { translateY }, { scale }],
            },
          ]}
        >
          <View style={styles.handlePill} />
          <SynjalAiChatView onClose={handleAnimatedClose} closeIcon="close" isModal />
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0E190C',
  },
  sheet: {
    flex: 1,
    backgroundColor: '#F6F4EB',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 18,
  },
  handlePill: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D6D2C4',
    marginTop: 10,
  },
});
