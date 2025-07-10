import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useThemeStyles } from "../components/Styles";
import { Dropdown } from 'react-native-element-dropdown';

const TestScreen = () => {
    const styles = useThemeStyles();
    const [value, setValue] = useState(null);
    return (
        <View style={styles.container}>
            <Dropdown
                data={[
                    { label: 'Item 1', value: '1' },
                    { label: 'Item 2', value: '2' },
                    { label: 'Item 3', value: '3' },
                ]}
                labelField="label"
                valueField="value"
                placeholder="Select item"
                placeholderStyle={styles.placeholder}
                value={value}
                onChange={item => setValue(item.value)}
                renderItem={item => (<Text style={{ padding: 10 }}>{item.label}</Text>)}
                selectedTextStyle={styles.text}
                style={[styles.textInput, { padding: 10 }]}
            />
            <Text style={styles.text}>Selected Value: {value}</Text>
        </View>
    );
}

export default TestScreen;