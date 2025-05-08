# Expo Testing Alternatives for React Native

## Overview

This document summarizes alternatives to `@testing-library/react-native` for testing Expo applications, specifically focusing on approaches that avoid dependency conflicts with newer versions of React and React Native.

## Background

The project encountered version dependency errors when using `@testing-library/react-native` with React 19.0.0. We explored and implemented Expo-specific testing alternatives that work better with the Expo ecosystem.

## Current Testing Setup

The initial setup used:
- `@testing-library/react-native` for component testing
- `jest-expo` as the Jest preset
- `jest-fetch-mock` for API mocking
- `string-similarity` for fuzzy component matching

## Expo-Compatible Testing Approach

We replaced `@testing-library/react-native` with `react-test-renderer`, which is officially supported by React and works well with Expo applications.

### Key Components

1. **TestRenderer from react-test-renderer**:
   ```javascript
   import TestRenderer, { act } from 'react-test-renderer';
   ```

2. **Proper act() wrapping**:
   ```javascript
   await act(async () => {
     renderer = TestRenderer.create(<Component />);
   });
   ```

3. **Component queries**:
   ```javascript
   // Find by component type
   const inputs = testRenderer.root.findAllByType(TextInput);
   
   // Find by props
   const button = testRenderer.root.findAll(node => 
     node.props.testID === 'sign-up-button'
   )[0];
   ```

4. **Event simulation**:
   ```javascript
   await act(async () => {
     button.props.onPress();
   });
   ```

## Helper Functions

Several helper functions were created to improve testing:

1. **Finding components by text content**:
   ```javascript
   const fuzzySearchByText = (testRenderer, text, customErrorMessage) => {
     // Implementation details...
   };
   ```

2. **Finding input fields by placeholder**:
   ```javascript
   const findInputByPlaceholder = (testRenderer, placeholderText, excludeText = null) => {
     // Implementation details...
   };
   ```

3. **Finding touchable components with specific children**:
   ```javascript
   const findTouchableWithChild = (testRenderer, childNodeMatcher) => {
     // Implementation details...
   };
   ```

## Benefits of This Approach

1. **Compatibility**: Works better with Expo's component ecosystem and avoids version conflicts
2. **Performance**: Generally faster than @testing-library/react-native
3. **Stability**: Less prone to breaking with React Native version updates
4. **Integration**: Better integration with jest-expo preset

## Implementation Journey with Prompts

### Initial Problem

**Initial prompt**:
```
I'll look into Expo-specific alternatives for the testing-library/react-native dependency in this test file. Let me analyze the current testing setup and find suitable Expo alternatives.
```

The project faced dependency conflicts with `@testing-library/react-native` when using React 19.0.0 and React Native 0.79.2. Updating React to version 19.1.0 resolved some initial compatibility issues but didn't address all the test-specific problems.

### Iteration 1: Basic TestRenderer Implementation

**Prompt**:
```
Yes please try this approach
```

We created a sample test file `ExpoTestExample.js` to demonstrate the TestRenderer approach:

```javascript
import React from 'react';
import { Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import TestRenderer from 'react-test-renderer';
import SignUpScreen from '../app/screens/SignUpScreen';
import fetchMock from 'jest-fetch-mock';

describe('SignUpScreen using Expo-specific testing approach', () => {
  const createTestRenderer = () => {
    return TestRenderer.create(
      <NavigationContainer>
        <SignUpScreen />
      </NavigationContainer>
    );
  };

  it('should have an email input field', () => {
    const testRenderer = createTestRenderer();
    const emailInput = testRenderer.root.findAll(
      node => node.props.placeholder && 
      node.props.placeholder.toLowerCase().includes('email')
    );
    expect(emailInput.length).toBeGreaterThan(0);
  });
  
  // More tests...
});
```

**Results**: The tests failed with errors about updates not being wrapped in `act()` and navigation container errors.

### Iteration 2: Adding act() and Navigation Mocks

**Prompt**:
```
I updated the versin of react to 19.1.0 and that fixed this specific error. Can you help me iterate on running the tests and fixing errors
```

We updated the test implementation with proper `act()` wrapping and navigation mocking:

```javascript
// Mock the navigation hooks
jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
    }),
  };
});

// Create a test renderer instance with proper act() wrapping
const createSignUpScreenRenderer = async () => {
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(<SignUpScreen />);
  });
  return renderer;
};
```

**Results**: While this fixed some issues, we still encountered errors with component unmounting and test sequence.

### Iteration 3: Converting Primary Test File

**Prompt**:
```
the tests all passed, please also update SignupScreen.test.js in the same fashion to match the ExpoTestExample.js pattern.
```

We converted the main `SignUpScreen.test.js` file to use the TestRenderer approach, implementing helpers for finding components:

```javascript
// Helper for fuzzy text search in components
const fuzzySearchByText = (testRenderer, text, customErrorMessage) => {
  const threshold = 0.7;
  const textNodes = testRenderer.root.findAllByType(Text);
  // Filter logic...
  return bestMatch;
};

// Helper for finding input fields by placeholder
const findInputByPlaceholder = (testRenderer, placeholderText, excludeText = null) => {
  // Implementation...
};
```

**Results**: Many basic tests passed, but we encountered errors with interactive elements like checkboxes and buttons.

### Iteration 4: Fixing Touchable Interactions

**Prompt**: (Running tests revealed errors with touchable interactions, leading to this iteration)

We created a helper to find touchable components containing specific child elements:

```javascript
const findTouchableWithChild = (testRenderer, childNodeMatcher) => {
  return testRenderer.root.findAllByType(TouchableOpacity).filter(touchable => {
    try {
      const matchingChildren = touchable.findAll(childNodeMatcher);
      return matchingChildren.length > 0;
    } catch (e) {
      return false;
    }
  });
};
```

**Results**: Most tests started passing (16 of 18), but we still had issues with the form submission tests.

### Iteration 5: Fixing Checkbox Interaction

**Prompt**: (Test results showed issues with checkbox detection and interaction)

After examining the `CheckBox.js` component structure, we updated our approach to find and interact with checkboxes:

```javascript
// Find checkbox components - check the component structure according to CheckBox.js
const checkboxIcons = testRenderer.root.findAll(node => 
  node.props && node.props.name === 'checkbox-blank-outline'
);

// For each checkbox icon, find its parent Pressable component
const checkboxPressables = checkboxIcons.map(icon => {
  let parent = icon.parent;
  while (parent && parent.type && parent.type.name !== 'Pressable') {
    parent = parent.parent;
  }
  return parent;
}).filter(Boolean);

// Check both checkboxes by simulating press
await act(async () => {
  checkboxPressables[0].props.onPress();
  checkboxPressables[1].props.onPress();
});
```

**Results**: All 18 tests passed successfully! The final implementation properly handled all the complex component interactions.

### Final Documentation

**Prompt**:
```
Can you export this chat session in a markdown file I can sharE?
```

Generated this documentation file to share the Expo testing alternative approach.

**Additional Request**:
```
Yes please add the iterations of tests that were executed with the results each time and then the subsequent changes that you made to fix them until the final working result
```

Added detailed implementation journey with iterations and results.

**Current Request**:
```
Can you also show the prompts I added at each step so that someone else can see the prompts that were used to arrive at the final result
```

Updated to include the prompts that were used at each step of the implementation.

## Final Results

With our complete implementation in place, all 18 tests passed successfully:

```
Test Suites: 1 passed, 1 total
Tests:       18 passed, 18 total
Snapshots:   0 total
Time:        1.306 s
```

## Example Implementation

Full implementation examples can be found in:
- `__tests__/ExpoTestExample.js` - Initial example
- `__tests__/SignUpScreen.test.js` - Complete implementation

## Conclusion

By using `react-test-renderer` with proper component querying techniques and helper functions, we created a robust testing approach that's compatible with Expo and newer versions of React/React Native. This approach eliminates dependency issues while maintaining comprehensive test coverage.

This implementation journey demonstrates the iterative process of developing a testing strategy that works with Expo's specific component architecture and React's latest versions. Each iteration addressed specific challenges with component rendering, navigation integration, and interactive element testing.