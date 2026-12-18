import { useBaseStyle } from "@/contexts/StyleContext";
import { MaterialIcons } from "@expo/vector-icons";
import { useCallback, useEffect, useRef } from "react";
import {
    NativeScrollEvent,
    NativeSyntheticEvent,
    Platform,
    ScrollView as RNScrollView,
    ScrollViewProps,
    StyleSheet,
} from "react-native";
import {
    Gesture,
    GestureDetector,
    GestureHandlerRootView,
    GestureType,
    ScrollView as GestureScrollView,
} from "react-native-gesture-handler";
import Animated, {
    Easing,
    cancelAnimation,
    interpolate,
    useAnimatedProps,
    useAnimatedStyle,
    useDerivedValue,
    useSharedValue,
    withDelay,
    withRepeat,
    withSpring,
    withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

export type PullToRefreshScrollViewProps = ScrollViewProps & {
    /** Chamada ao soltar a tela depois de puxar o suficiente. O indicador some quando a promessa termina. */
    onRefresh: () => Promise<unknown>;
    /** Desliga o gesto (ex.: enquanto outra operação está em andamento). */
    disabled?: boolean;
};

/**
 * ScrollView com "puxar para atualizar" animado.
 *
 * No navegador o gesto fica desligado: o RNGH desativa a rolagem por toque
 * do próprio navegador e o celular já tem o puxar do navegador.
 */
export function PullToRefreshScrollView(
    props: PullToRefreshScrollViewProps
) {
    if (Platform.OS === "web") {
        const { onRefresh: _onRefresh, disabled: _disabled, ...rest } = props;

        return <RNScrollView {...rest} />;
    }

    return <NativePullToRefreshScrollView {...props} />;
}

/* Distância (px) que precisa ser puxada para disparar a atualização. */
const THRESHOLD = 76;
/* Quanto a tela pode descer, no máximo. */
const MAX_PULL = 120;
/* Onde a tela fica parada enquanto atualiza. */
const HOLD = 68;
/* Distância de arrasto ignorada até o gesto ativar (evita um "pulo" inicial). */
const ACTIVATION_SLOP = 10;
/* Tempo mínimo mostrando a animação, para não piscar quando a API responde rápido. */
const MIN_REFRESH_MS = 800;

const BADGE = 46;
const STROKE = 3;
const RADIUS = (BADGE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ARC_SPINNING = 0.3;

const SPRING = { damping: 18, stiffness: 190, mass: 0.9 } as const;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Resistência crescente: quanto mais puxa, mais "duro" fica. */
function rubberBand(distance: number) {
    "worklet";
    return MAX_PULL * (1 - Math.exp((-distance * 1.4) / MAX_PULL));
}

function NativePullToRefreshScrollView({
    onRefresh,
    disabled = false,
    onScroll,
    children,
    ...scrollProps
}: PullToRefreshScrollViewProps) {
    const { theme } = useBaseStyle();

    const panRef = useRef<GestureType | undefined>(undefined);
    const onRefreshRef = useRef(onRefresh);

    // Distância atual de descida da tela (px).
    const pull = useSharedValue(0);
    // Posição de rolagem do conteúdo (só puxa quando está no topo).
    const scrollY = useSharedValue(0);
    const startX = useSharedValue(0);
    const startY = useSharedValue(0);
    const refreshing = useSharedValue(0);
    const gestureDisabled = useSharedValue(disabled ? 1 : 0);
    // Parte da volta do arco que está preenchida (0 a 1).
    const arc = useSharedValue(0);
    // Rotação (graus) do arco e do ícone.
    const spin = useSharedValue(0);
    // 1 quando já puxou o bastante para disparar ao soltar.
    const armed = useSharedValue(0);

    useEffect(() => {
        onRefreshRef.current = onRefresh;
    }, [onRefresh]);

    useEffect(() => {
        gestureDisabled.value = disabled ? 1 : 0;
    }, [disabled, gestureDisabled]);

    const armedAnim = useDerivedValue(() =>
        withSpring(armed.value, { damping: 11, stiffness: 230 })
    );
    const refreshingAnim = useDerivedValue(() =>
        withTiming(refreshing.value, { duration: 220 })
    );

    const runRefresh = useCallback(async () => {
        const startedAt = Date.now();

        try {
            await onRefreshRef.current();
        } catch {
            // Quem chama decide como mostrar o erro (toast etc.).
        }

        const elapsed = Date.now() - startedAt;

        if (elapsed < MIN_REFRESH_MS) {
            await new Promise<void>((resolve) =>
                setTimeout(resolve, MIN_REFRESH_MS - elapsed)
            );
        }

        cancelAnimation(spin);
        refreshing.value = 0;
        armed.value = 0;
        // Fecha o anel e então devolve a tela ao lugar.
        arc.value = withTiming(1, { duration: 220 });
        pull.value = withDelay(
            200,
            withTiming(0, {
                duration: 360,
                easing: Easing.out(Easing.cubic),
            })
        );
    }, [arc, armed, pull, refreshing, spin]);

    const pan = Gesture.Pan()
        .withRef(panRef)
        .manualActivation(true)
        .onTouchesDown((event) => {
            "worklet";
            const touch = event.allTouches[0];

            if (touch) {
                startX.value = touch.absoluteX;
                startY.value = touch.absoluteY;
            }
        })
        .onTouchesMove((event, manager) => {
            "worklet";
            const touch = event.allTouches[0];

            if (!touch) {
                return;
            }

            const dx = touch.absoluteX - startX.value;
            const dy = touch.absoluteY - startY.value;
            const mostlyHorizontal =
                Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10;

            // Só assume o gesto quando está no topo e o dedo desce. Em qualquer
            // outro caso a rolagem normal da lista continua funcionando.
            if (
                gestureDisabled.value === 1 ||
                refreshing.value === 1 ||
                scrollY.value > 0.5 ||
                dy < -4 ||
                mostlyHorizontal
            ) {
                manager.fail();
                return;
            }

            if (dy > ACTIVATION_SLOP) {
                manager.activate();
            }
        })
        .onUpdate((event) => {
            "worklet";
            const distance = Math.max(0, event.translationY - ACTIVATION_SLOP);

            pull.value = rubberBand(distance);
            arc.value = Math.min(pull.value / THRESHOLD, 1);
            spin.value = arc.value * 270;
            armed.value = pull.value >= THRESHOLD ? 1 : 0;
        })
        .onFinalize((_event, success) => {
            "worklet";

            if (refreshing.value === 1) {
                return;
            }

            if (success && pull.value >= THRESHOLD) {
                refreshing.value = 1;
                pull.value = withSpring(HOLD, SPRING);
                arc.value = withTiming(ARC_SPINNING, { duration: 260 });
                spin.value = withRepeat(
                    withTiming(spin.value + 360, {
                        duration: 900,
                        easing: Easing.linear,
                    }),
                    -1,
                    false
                );
                scheduleOnRN(runRefresh);
                return;
            }

            armed.value = 0;
            arc.value = withTiming(0, { duration: 200 });
            pull.value = withSpring(0, SPRING);
        });

    const handleScroll = useCallback(
        (event: NativeSyntheticEvent<NativeScrollEvent>) => {
            scrollY.value = event.nativeEvent.contentOffset.y;
            onScroll?.(event);
        },
        [onScroll, scrollY]
    );

    const contentStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: pull.value }],
    }));

    // O selo fica centrado no espaço que a tela abre ao descer.
    const badgeStyle = useAnimatedStyle(() => {
        const appear = interpolate(
            pull.value,
            [0, THRESHOLD * 0.5],
            [0, 1],
            "clamp"
        );

        return {
            opacity: appear,
            transform: [
                { translateY: pull.value / 2 - BADGE / 2 },
                { scale: (0.55 + 0.45 * appear) * (1 + 0.14 * armedAnim.value) },
            ],
        };
    });

    const arcProps = useAnimatedProps(() => ({
        strokeDashoffset: CIRCUMFERENCE * (1 - arc.value),
    }));

    const spinStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${spin.value}deg` }],
    }));

    const arrowStyle = useAnimatedStyle(() => ({
        opacity: 1 - refreshingAnim.value,
        transform: [{ rotate: `${armedAnim.value * 180}deg` }],
    }));

    const syncStyle = useAnimatedStyle(() => ({
        opacity: refreshingAnim.value,
        transform: [{ rotate: `${spin.value}deg` }],
    }));

    return (
        <GestureHandlerRootView style={styles.root}>
            <Animated.View
                pointerEvents="none"
                style={[
                    styles.badge,
                    {
                        backgroundColor: theme.button,
                        borderColor: theme.inputPlaceHolder,
                    },
                    badgeStyle,
                ]}
            >
                <Animated.View style={[StyleSheet.absoluteFill, spinStyle]}>
                    <Svg width={BADGE} height={BADGE}>
                        <AnimatedCircle
                            cx={BADGE / 2}
                            cy={BADGE / 2}
                            r={RADIUS}
                            stroke={theme.accent}
                            strokeWidth={STROKE}
                            strokeLinecap="round"
                            strokeDasharray={CIRCUMFERENCE}
                            fill="none"
                            rotation={-90}
                            origin={`${BADGE / 2}, ${BADGE / 2}`}
                            animatedProps={arcProps}
                        />
                    </Svg>
                </Animated.View>

                <Animated.View style={[styles.icon, arrowStyle]}>
                    <MaterialIcons
                        name="arrow-downward"
                        size={22}
                        color={theme.primary}
                    />
                </Animated.View>

                <Animated.View style={[styles.icon, syncStyle]}>
                    <MaterialIcons
                        name="sync"
                        size={22}
                        color={theme.primary}
                    />
                </Animated.View>
            </Animated.View>

            <GestureDetector gesture={pan}>
                <Animated.View style={[styles.content, contentStyle]}>
                    <GestureScrollView
                        {...scrollProps}
                        simultaneousHandlers={panRef}
                        onScroll={handleScroll}
                        scrollEventThrottle={16}
                        bounces={false}
                        overScrollMode="never"
                    >
                        {children}
                    </GestureScrollView>
                </Animated.View>
            </GestureDetector>
        </GestureHandlerRootView>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        width: "100%",
        overflow: "hidden",
    },

    content: {
        flex: 1,
    },

    badge: {
        position: "absolute",
        top: 0,
        alignSelf: "center",
        width: BADGE,
        height: BADGE,
        borderRadius: BADGE / 2,
        borderWidth: 1,
        alignItems: "center",
        justifyContent: "center",
    },

    icon: {
        position: "absolute",
        alignItems: "center",
        justifyContent: "center",
    },
});
