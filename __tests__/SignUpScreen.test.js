import React from "react";
import { Text, TextInput, TouchableOpacity } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import stringSimilarity from 'string-similarity';
import fetchMock from 'jest-fetch-mock';
import SignUpScreen from '../app/screens/SignUpScreen';

fetchMock.enableMocks();

const testErrors = []; // Array to store error messages
const testData = { // Test data to be used in the POST request
    email: 'test@example.com',
    region: 'US',
    phone: '1234567890',
    birthDate: '2000-01-01',
    password: 'P@ssword123',
};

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

// Helper for fuzzy text search in components
const fuzzySearchByText = (testRenderer, text, customErrorMessage) => {
  const threshold = 0.7; // Allow 70% similarity
  
  // Find all text nodes
  const textNodes = testRenderer.root.findAllByType(Text);
  
  // Filter for text that matches our search
  const matchedElements = textNodes.filter(node => {
    const nodeText = node.props.children?.toString().toLowerCase() || '';
    const containsMatch = nodeText.includes(text.toLowerCase()); 
    const fuzzyMatch = stringSimilarity.compareTwoStrings(nodeText, text) >= threshold;
    return containsMatch || fuzzyMatch;
  });
  
  const result = matchedElements.length > 0;
  if (!result) {
    testErrors.push(customErrorMessage || `Unable to find text "${text}"`);
    return null;
  }
  
  // Return the best matching element
  const bestMatchIndex = matchedElements.findIndex(node => {
    const nodeText = node.props.children?.toString().toLowerCase() || '';
    return stringSimilarity.compareTwoStrings(nodeText, text) >= threshold;
  });
  
  return bestMatchIndex >= 0 ? matchedElements[bestMatchIndex] : matchedElements[0];
};

// Helper for finding input fields by placeholder
const findInputByPlaceholder = (testRenderer, placeholderText, excludeText = null) => {
  const threshold = 0.7;
  
  // Find all TextInput nodes
  const inputs = testRenderer.root.findAllByType(TextInput);
  
  // Filter for inputs that match our placeholder search
  const matchedInputs = inputs.filter(node => {
    const placeholder = node.props.placeholder?.toLowerCase() || '';
    const containsMatch = placeholder.includes(placeholderText.toLowerCase());
    const fuzzyMatch = stringSimilarity.compareTwoStrings(placeholder, placeholderText) >= threshold;
    
    // Exclude text if provided (e.g., exclude "confirm" when searching for "password")
    if (excludeText) {
      const containsExclude = placeholder.includes(excludeText.toLowerCase());
      const fuzzyExclude = stringSimilarity.compareTwoStrings(placeholder, excludeText) >= threshold;
      return (containsMatch || fuzzyMatch) && !(containsExclude || fuzzyExclude);
    }

    return containsMatch || fuzzyMatch;
  });
  
  if (matchedInputs.length === 0) {
    testErrors.push(`Unable to find input with placeholder "${placeholderText}"`);
    return null;
  }
  
  return matchedInputs[0];
};

// Helper to find TouchableOpacity components containing specified elements
const findTouchableWithChild = (testRenderer, childNodeMatcher) => {
  // Find all TouchableOpacity components
  return testRenderer.root.findAllByType(TouchableOpacity).filter(touchable => {
    // Check if any of its children match the provided matcher function
    try {
      const matchingChildren = touchable.findAll(childNodeMatcher);
      return matchingChildren.length > 0;
    } catch (e) {
      return false; // If there's an error in the search, this isn't a match
    }
  });
};

// Helper to fill form data and submit
const fillAndSubmitForm = async (testRenderer) => {
  // Find input fields
  const emailInput = findInputByPlaceholder(testRenderer, 'email');
  const phoneInput = findInputByPlaceholder(testRenderer, 'phone');
  const birthDateInput = findInputByPlaceholder(testRenderer, 'birth date');
  const passwordInput = findInputByPlaceholder(testRenderer, 'password', 'confirm');
  const confirmPasswordInput = findInputByPlaceholder(testRenderer, 'confirm password');
  
  // Set values on input fields
  await act(async () => {
    emailInput.props.onChangeText(testData.email);
    phoneInput.props.onChangeText(testData.phone);
    birthDateInput.props.onChangeText(testData.birthDate);
    passwordInput.props.onChangeText(testData.password);
    confirmPasswordInput.props.onChangeText(testData.password);
  });
  
  // Find checkbox components - check the component structure according to CheckBox.js
  // First, find all MaterialCommunityIcons with checkbox-blank-outline name
  const checkboxIcons = testRenderer.root.findAll(node => 
    node.props && node.props.name === 'checkbox-blank-outline'
  );
  
  if (checkboxIcons.length !== 2) {
    testErrors.push(`Expected to find 2 checkbox icons, found ${checkboxIcons.length}`);
    return null;
  }
  
  // For each checkbox icon, find its parent Pressable component
  const checkboxPressables = checkboxIcons.map(icon => {
    let parent = icon.parent;
    while (parent && parent.type && parent.type.name !== 'Pressable') {
      parent = parent.parent;
    }
    return parent;
  }).filter(Boolean);
  
  if (checkboxPressables.length !== 2) {
    testErrors.push(`Expected to find 2 checkbox pressables, found ${checkboxPressables.length}`);
    return null;
  }
  
  // Check both checkboxes by simulating press on their Pressable containers
  await act(async () => {
    checkboxPressables[0].props.onPress();
    checkboxPressables[1].props.onPress();
  });
  
  // Find the sign up button
  const signUpButton = testRenderer.root.findAll(node => 
    node.props.testID === 'sign-up-button'
  )[0];
  
  if (!signUpButton) {
    testErrors.push('Unable to find sign-up button');
    return null;
  }
  
  // Clear fetch mock calls to ensure we only get the latest
  fetchMock.mockClear();
  
  // Click the sign up button
  await act(async () => {
    signUpButton.props.onPress();
    // Give time for the fetch to complete
    await new Promise(resolve => setTimeout(resolve, 50));
  });
  
  // Return the first fetch call
  return fetchMock.mock.calls[0]; 
};

afterAll(() => {
  if (testErrors.length > 0) {
    let message = '\n=============================== TEST FAILURES SUMMARY ===============================';
    message += `\n${testErrors.length} test(s) failed:`;
    testErrors.forEach((error) => message += `\n\t● ${error}`);
    message += '\nSee logs below for more details.';
    message += '\n=====================================================================================';
    console.log(message);
  }
});

describe('Check for SignUpScreen input fields', () => {
  it('should have an EMAIL input field', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const emailInput = findInputByPlaceholder(testRenderer, 'email');
    expect(emailInput).toBeTruthy();
  });

  it('should have a BIRTH DATE input field', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const birthDateInput = findInputByPlaceholder(testRenderer, 'birth date');
    expect(birthDateInput).toBeTruthy();
  });

  it('should have a PHONE input field', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const phoneInput = findInputByPlaceholder(testRenderer, 'phone');
    expect(phoneInput).toBeTruthy();
  });

  it('should have a COUNTRY CODES dropdown list', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const dropdown = testRenderer.root.findAll(node => 
      node.props.testID === 'country-code-dropdown'
    )[0];
    if (!dropdown) testErrors.push('Unable to find a dropdown list with a testID of "country-code-dropdown"');
    expect(dropdown).toBeTruthy();
  });

  it('should have a PASSWORD input field', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const passwordInput = findInputByPlaceholder(testRenderer, 'password', 'confirm');
    expect(passwordInput).toBeTruthy();
  });

  it('should have a CONFIRM PASSWORD input field', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const confirmPasswordInput = findInputByPlaceholder(testRenderer, 'confirm password');
    expect(confirmPasswordInput).toBeTruthy();
  });
});

describe('Check for checkbox elements', () => {
  it('should have two checkboxes', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    
    // Look for non-checked checkboxes
    const uncheckedCheckboxes = testRenderer.root.findAll(node => 
      node.props.name === 'checkbox-blank-outline'
    );
    if (uncheckedCheckboxes.length !== 2) testErrors.push('Expected to find 2 checkboxes, found ' + uncheckedCheckboxes.length);
    expect(uncheckedCheckboxes.length).toBe(2);
    
    // Make sure no checked checkboxes initially
    const checkedCheckboxes = testRenderer.root.findAll(node => 
      node.props.name === 'checkbox-marked'
    );
    if (checkedCheckboxes.length > 0) testErrors.push('Checkboxes should not be checked initially');
    expect(checkedCheckboxes.length).toBe(0);
  });

  it('should have a checkbox for SMS consent', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const smsText = fuzzySearchByText(testRenderer, 'I consent to receive messages via SMS');
    expect(smsText).toBeTruthy();
  });

  it('should have a checkbox for terms and conditions', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const termsText = fuzzySearchByText(testRenderer, 'agree to STEDI');
    expect(termsText).toBeTruthy();
  });

  it('should mention the PRIVACY POLICY', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const privacyText = fuzzySearchByText(testRenderer, 'Privacy Policy');
    expect(privacyText).toBeTruthy();
  });

  it('should mention the TERMS OF USE', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const termsText = fuzzySearchByText(testRenderer, 'Terms of Use');
    expect(termsText).toBeTruthy();
  });

  it('should mention the COOKIE POLICY', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const cookieText = fuzzySearchByText(testRenderer, 'Cookie Policy');
    expect(cookieText).toBeTruthy();
  });
});

describe('Check for SignUpScreen functionality', () => {
  it('should have the US country code selected by default', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    const usFlag = fuzzySearchByText(testRenderer, '🇺🇸');
    expect(usFlag).toBeTruthy();
  });

  it('should have secure text entry for password fields', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    
    const passwordInput = findInputByPlaceholder(testRenderer, 'password', 'confirm');
    const confirmPasswordInput = findInputByPlaceholder(testRenderer, 'confirm password');

    expect(passwordInput.props.secureTextEntry).toBe(true);
    expect(confirmPasswordInput.props.secureTextEntry).toBe(true);
  });

  it('should have a toggle for password/confirm password visibility', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    
    // Find password inputs
    const passwordInput = findInputByPlaceholder(testRenderer, 'password', 'confirm');
    const confirmPasswordInput = findInputByPlaceholder(testRenderer, 'confirm password');
    
    // Find eye icon touchables
    const eyeIconTouchables = findTouchableWithChild(testRenderer, node => 
      node.props && node.props.name === 'eye-off-outline'
    );
    if (eyeIconTouchables.length === 0) testErrors.push('Unable to find an eye-off-outline icon for password visibility toggle');
    expect(eyeIconTouchables.length).toBeGreaterThan(0);
    
    // Check secureTextEntry before toggle
    if (passwordInput.props.secureTextEntry !== true) testErrors.push('Password input should be secure text entry by default');
    if (confirmPasswordInput.props.secureTextEntry !== true) testErrors.push('Confirm password input should be secure text entry by default');
    expect(passwordInput.props.secureTextEntry).toBe(true);
    expect(confirmPasswordInput.props.secureTextEntry).toBe(true);
    
    // Simulate toggle button press
    await act(async () => {
      eyeIconTouchables[0].props.onPress();
    });
    
    // At least one of the passwords should now be visible
    if (passwordInput.props.secureTextEntry !== false &&
        confirmPasswordInput.props.secureTextEntry !== false) {
      testErrors.push('Password visibility should change after clicking the eye icon');
    }
    expect(
      passwordInput.props.secureTextEntry === false || 
      confirmPasswordInput.props.secureTextEntry === false
    ).toBe(true);
  });

  it('should have a SIGN UP button', async () => {
    const testRenderer = await createSignUpScreenRenderer();
    
    const signUpButton = testRenderer.root.findAll(node => 
      node.props.testID === 'sign-up-button'
    )[0];
    if (!signUpButton) testErrors.push('Unable to find button with a testID of "sign-up-button"');
    expect(signUpButton).toBeTruthy();
    
    // Check for Sign Up text in the button
    const buttonText = signUpButton.findByType(Text);
    if (!buttonText || stringSimilarity.compareTwoStrings(buttonText.props.children.toLowerCase(), 'sign up') < 0.7)
        testErrors.push('Sign-up button should contain the text "Sign Up"');
    expect(stringSimilarity.compareTwoStrings(buttonText.props.children.toLowerCase(), 'sign up') > 0.7).toBeTruthy();
  });

  it('should POST to https://dev.stedi.me/user upon successful submission', async () => {
    // Mock fetch response for successful submission
    fetchMock.mockResponseOnce(JSON.stringify({ success: true }), { status: 200 });
    
    const testRenderer = await createSignUpScreenRenderer();
    const fetchCall = await fillAndSubmitForm(testRenderer);

    if (!fetchCall) testErrors.push('Unable to submit the form');
    expect(fetchCall).toBeTruthy();
    if (fetchCall[0] !== 'https://dev.stedi.me/user') testErrors.push('Expected POST URL to be https://dev.stedi.me/user');
    expect(fetchCall[0]).toBe('https://dev.stedi.me/user');
  });

  it('should POST the expected payload', async () => {
    // Mock fetch response for successful submission
    fetchMock.mockResponseOnce(JSON.stringify({ success: true }), { status: 200 });
    
    const testRenderer = await createSignUpScreenRenderer();
    const fetchCall = await fillAndSubmitForm(testRenderer);
    
    expect(fetchCall).toBeTruthy();
    
    const requestOptions = fetchCall[1];
    if (requestOptions.method !== 'POST') testErrors.push('Expected POST method, found ' + requestOptions.method);
    expect(requestOptions.method).toBe('POST');
    
    const payload = JSON.parse(requestOptions.body);
    
    // Helper to check payload fields
    const checkPayload = (field, expectedValue) => {
      if (!payload[field]) testErrors.push(`Expected payload to have field "${field}"`);
      expect(payload[field]).toBeTruthy();
      
      if (expectedValue) {
        if (payload[field] !== expectedValue) testErrors.push(`Expected payload field "${field}" to be "${expectedValue}", found "${payload[field]}"`);
        expect(payload[field]).toBe(expectedValue);
      } else {
        // If no expected value, check if it's a timestamp
        if (typeof payload[field] !== 'number') testErrors.push(`Expected payload field "${field}" to be a timestamp`);
        expect(typeof payload[field]).toBe('number');
      }
    };
    
    // Check all expected fields
    checkPayload('userName', testData.email);
    checkPayload('email', testData.email);
    checkPayload('phone', testData.phone);
    checkPayload('region', testData.region);
    checkPayload('birthDate', testData.birthDate);
    checkPayload('password', testData.password);
    checkPayload('verifyPassword', testData.password);
    checkPayload('agreedToTermsOfUseDate');
    checkPayload('agreedToCookiePolicyDate');
    checkPayload('agreedToPrivacyPolicyDate');
    checkPayload('agreedToTextMessageDate');
  });
});
