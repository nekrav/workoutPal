/**
 * @format
 */

import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';
import {registerBackgroundEvents} from './src/services/notifications';

// Notifee requires a background event handler registered from the entry point
// so reminder taps are handled when the app is backgrounded or killed.
registerBackgroundEvents();

AppRegistry.registerComponent(appName, () => App);
