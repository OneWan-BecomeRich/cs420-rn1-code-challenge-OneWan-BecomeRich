import React from 'react';
import { Text } from 'react-native';

// Mocking all icons as simple Text components
export const MaterialCommunityIcons = ({ name, ...props }) => (
    <Text {...props}>{name}</Text>
);
