import React from 'react';
import {View, Text, TouchableOpacity, Image, Alert, useColorScheme} from 'react-native';
import AsyncStorage from "@react-native-async-storage/async-storage";
import {useNavigation} from "@react-navigation/native";
import {useThemeStyles} from "../components/Styles";

const HomeScreen = () => {
    const navigation = useNavigation();
    const styles = useThemeStyles();
    const colorScheme = useColorScheme(); // Detect light/dark mode
    const [loggedIn, setLoggedIn] = React.useState(false);
    const [sessionToken, setSessionToken] = React.useState('');
    const [userName, setUserName] = React.useState('');

    // Check if the user is already logged in upon loading the screen
    React.useEffect(() => {
        getSessionToken();
    }, [setLoggedIn]);

    // Check for a session token in AsyncStorage. If a valid token is found, set the user as logged in
    const getSessionToken = async () => {
        const sessionToken = await AsyncStorage.getItem('sessionToken');
        console.info('sessionToken:', sessionToken);

        if (sessionToken) {
            const validateResponse = await fetch('https://dev.stedi.me/validate/' + sessionToken,
                {
                    method: 'GET',
                    headers: {
                        'content-type': 'text/plain',
                    }
                }
            );

            if (validateResponse.status === 200) { // 200 means the token is valid
                const userName = await validateResponse.text();
                setUserName(userName);
                setSessionToken(sessionToken);
                console.info('Logged in as', userName);
                setLoggedIn(true);
            } else {
                console.info('Invalid session token');
                await AsyncStorage.removeItem('sessionToken');
            }
        }
    }

    // Log the user out by removing data from AsyncStorage
    function handleLogout() {
        AsyncStorage.removeItem('sessionToken');
        setLoggedIn(false);
        console.info('Logged out');
    }

    // Show a confirmation dialog before deleting the user's account
    const showDeletionConfirmation = () => {
        Alert.alert(
            "Confirm Account Deletion",
            "Are you sure you want to delete your account?",
            [
                {text: "No", style: "cancel", onPress: () => console.log("User deletion canceled")},
                {text: "Yes", onPress: () => handleDeleteUser()}
            ]
        );
    }

    // Delete the user's account by sending a DELETE request to the server
    function handleDeleteUser() {
        fetch('https://dev.stedi.me/user/' + userName,
            {
                method: 'DELETE',
                headers: {
                    'content-type': 'text/plain',
                    'suresteps.session.token': sessionToken,
                },
            }).then(response => {
            if (response.status === 200) {
                console.warn('Deleted user', userName);
                handleLogout();
            } else {
                console.error('Failed to delete user', userName);
            }
        });
    }

    return (
        <View style={[styles.container, {alignItems: 'center'}]}>
            <Image
                source={colorScheme === 'dark' ? require('../../assets/images/STEDI-Logo-Dark.png') : require('../../assets/images/STEDI-Logo-Light.png')}
                style={{width: 300, height: 300}}
            />
            <Text style={styles.title}>Welcome to STEDI</Text>

            {loggedIn ? (
                // If logged in, display a welcome message
                <Text style={styles.largeText}>Hello, {userName}</Text>
            ) : (
                // If not logged in, display a message prompting the user to log in
                <Text style={styles.largeText}>Please log in to continue.</Text>
            )}

            {loggedIn ? (
                // If logged in, display a Log-Out button and Delete Account link
                <View>
                    <TouchableOpacity onPress={() => handleLogout()} style={styles.button}>
                        <Text style={styles.buttonText}>Log Out</Text>
                    </TouchableOpacity>
                    <Text style={styles.text}> Not interested in our services anymore? {' '}
                        <Text style={styles.redLink} onPress={() => showDeletionConfirmation()}>
                            Delete Account
                        </Text>
                    </Text>
                </View>
            ) : (
                // If not logged in, display a Log-In button and Sign-Up link
                <View>
                    <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.button}>
                        <Text style={styles.buttonText}>Login</Text>
                    </TouchableOpacity>
                    <Text style={styles.text}> Don't have an account? {' '}
                        <Text style={styles.blueLink} onPress={() => navigation.navigate('Sign Up')}>
                            Sign Up
                        </Text>
                    </Text>
                </View>
            )}
            <Text style={[styles.text, { position: 'absolute', bottom: 0, paddingBottom: 20 }]}>
                Are you a developer? You can use our {' '}
                <Text style={styles.blueLink} onPress={() => navigation.navigate('Test')}>
                    test page
                </Text>
                {' '} for testing purposes!
            </Text>
        </View>
    );
}

export default HomeScreen;
