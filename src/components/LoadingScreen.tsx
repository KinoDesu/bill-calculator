import { Background } from "@/components/background";
import { useBaseStyle } from "@/contexts/StyleContext";
import { MaterialIcons } from "@expo/vector-icons";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
    Easing,
    SharedValue,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withTiming,
} from "react-native-reanimated";

type LoadingScreenProps = {
    message: string;
    icon?: React.ComponentProps<typeof MaterialIcons>["name"];
    /** Desenha as formas de fundo do app. Desligue se a tela já tiver o próprio fundo. */
    withBackground?: boolean;
};

const RING_COUNT = 3;
const RING_SIZE = 150;
const BADGE_SIZE = 92;
const DOT_COUNT = 3;

export function LoadingScreen({
    message,
    icon = "restaurant",
    withBackground = true,
}: LoadingScreenProps) {
    const baseStyle = useBaseStyle();
    const { theme } = baseStyle;

    // 0 → 1 em loop: as ondas usam esse valor com defasagem entre si.
    const wave = useSharedValue(0);
    // Balanço leve do ícone central.
    const sway = useSharedValue(0);

    useEffect(() => {
        wave.value = withRepeat(
            withTiming(1, { duration: 2400, easing: Easing.linear }),
            -1,
            false
        );

        sway.value = withRepeat(
            withSequence(
                withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
                withTiming(-1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
                withTiming(0, { duration: 900, easing: Easing.inOut(Easing.sin) })
            ),
            -1,
            false
        );
    }, [wave, sway]);

    const badgeStyle = useAnimatedStyle(() => ({
        transform: [
            { scale: 1 + 0.04 * Math.sin(wave.value * Math.PI * 2) },
        ],
    }));

    const iconStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${sway.value * 10}deg` }],
    }));

    return (
        <View style={baseStyle.style.app}>
            {withBackground && <Background type="home" />}

            <View style={styles.center}>
                <View style={styles.badgeArea}>
                    {Array.from({ length: RING_COUNT }, (_, index) => (
                        <Ring
                            key={index}
                            index={index}
                            wave={wave}
                            color={theme.accent}
                        />
                    ))}

                    <Animated.View
                        style={[
                            styles.badge,
                            {
                                backgroundColor: theme.button,
                                borderColor: theme.accent,
                            },
                            badgeStyle,
                        ]}
                    >
                        <Animated.View style={iconStyle}>
                            <MaterialIcons
                                name={icon}
                                size={44}
                                color={theme.primary}
                            />
                        </Animated.View>
                    </Animated.View>
                </View>

                <Text style={[baseStyle.style.loadingText, styles.message]}>
                    {message}
                </Text>

                <View style={styles.dots}>
                    {Array.from({ length: DOT_COUNT }, (_, index) => (
                        <Dot
                            key={index}
                            index={index}
                            color={theme.accent}
                        />
                    ))}
                </View>
            </View>
        </View>
    );
}

function Ring({
    index,
    wave,
    color,
}: {
    index: number;
    wave: SharedValue<number>;
    color: string;
}) {
    const style = useAnimatedStyle(() => {
        // Cada onda está numa fase diferente do mesmo ciclo.
        const phase = (wave.value + index / RING_COUNT) % 1;

        return {
            opacity: (1 - phase) * 0.55,
            transform: [{ scale: 0.62 + phase * 0.9 }],
        };
    });

    return (
        <Animated.View
            style={[styles.ring, { borderColor: color }, style]}
        />
    );
}

function Dot({ index, color }: { index: number; color: string }) {
    const bounce = useSharedValue(0);

    useEffect(() => {
        bounce.value = withDelay(
            index * 160,
            withRepeat(
                withSequence(
                    withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) }),
                    withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }),
                    withTiming(0, { duration: 360 })
                ),
                -1,
                false
            )
        );
    }, [bounce, index]);

    const style = useAnimatedStyle(() => ({
        opacity: 0.45 + bounce.value * 0.55,
        transform: [
            { translateY: -7 * bounce.value },
            { scale: 1 + 0.25 * bounce.value },
        ],
    }));

    return (
        <Animated.View
            style={[styles.dot, { backgroundColor: color }, style]}
        />
    );
}

const styles = StyleSheet.create({
    center: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
    },

    badgeArea: {
        width: RING_SIZE,
        height: RING_SIZE,
        alignItems: "center",
        justifyContent: "center",
    },

    ring: {
        position: "absolute",
        width: RING_SIZE,
        height: RING_SIZE,
        borderRadius: RING_SIZE / 2,
        borderWidth: 2,
    },

    badge: {
        width: BADGE_SIZE,
        height: BADGE_SIZE,
        borderRadius: BADGE_SIZE / 2,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#000",
        shadowOpacity: 0.25,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 8,
    },

    message: {
        marginTop: 28,
    },

    dots: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        marginTop: 14,
        height: 20,
    },

    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
});
