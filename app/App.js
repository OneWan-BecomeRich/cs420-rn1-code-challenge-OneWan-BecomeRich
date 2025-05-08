import React from 'react';
import {NavigationContainer, DefaultTheme, DarkTheme} from '@react-navigation/native';
import {useColorScheme, StatusBar} from 'react-native';
import {createStackNavigator} from '@react-navigation/stack';
import HomeScreen from './screens/HomeScreen';
import LoginScreen from './screens/LoginScreen';
import SignUpScreen from './screens/SignUpScreen';
import TestScreen from './screens/TestScreen';

const Stack = createStackNavigator();

export default function App() {
    const colorScheme = useColorScheme();

    return (
        <>
            {/*Controls the color of the top bar of the app*/}
            <StatusBar
                barStyle={colorScheme === 'dark' ? 'light-content' : 'dark-content'}
                backgroundColor={colorScheme === 'dark' ? '#111' : '#fff'}
            />
            {/*Lays out the navigation structure of the app*/}
            <NavigationContainer theme={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
                <Stack.Navigator initialRouteName="Home" id="root">
                    <Stack.Screen name="Home" component={HomeScreen}/>
                    <Stack.Screen name="Login" component={LoginScreen}/>
                    <Stack.Screen name="Sign Up" component={SignUpScreen}/>
                    <Stack.Screen name="Test" component={TestScreen}/>
                </Stack.Navigator>
            </NavigationContainer>
        </>
    );
}
