import React, { useEffect, useRef, useState } from 'react';

import {
  BackHandler,
  Linking,
  Platform,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';

import WebView from 'react-native-webview';

import type { WebViewNavigation } from 'react-native-webview';

const SITE_URL = 'https://detbn-uam.vercel.app';

export default function HomeScreen() {
  const webViewRef = useRef<WebView<{}> | null>(null);

  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (canGoBack) {
          webViewRef.current?.goBack();
          return true;
        }

        return false;
      },
    );

    return () => backHandler.remove();
  }, [canGoBack]);

  const handleNavigation = (navigation: WebViewNavigation) => {
    setCanGoBack(navigation.canGoBack);
  };

  const handleShouldStartLoad = (request: { url: string }) => {
    const url = request.url;

    if (
      url.startsWith('tel:') ||
      url.startsWith('mailto:') ||
      url.startsWith('sms:')
    ) {
      Linking.openURL(url).catch(() => { });
      return false;
    }

    return true;
  };

  return (
    <View style={styles.container}>
      <StatusBar hidden={true} />

      <WebView<{}>
        ref={webViewRef}
        source={{ uri: SITE_URL }}
        style={styles.webView}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        originWhitelist={['*']}
        allowsBackForwardNavigationGestures={true}
        setSupportMultipleWindows={false}
        onNavigationStateChange={handleNavigation}
        onShouldStartLoadWithRequest={handleShouldStartLoad}
        startInLoadingState={false}
        pullToRefreshEnabled={true}
        cacheEnabled={true}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  webView: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});