import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import type { SyncStatus } from '../types';

interface Props {
  status: SyncStatus;
  size?: number;
}

export function SyncIndicator({ status, size = 14 }: Props) {
  if (status === 'synced') {
    return <Ionicons name="checkmark-circle" size={size} color={theme.colors.success} />;
  }
  return <Ionicons name="sync" size={size} color={theme.colors.muted} />;
}
