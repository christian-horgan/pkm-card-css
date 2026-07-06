<script setup lang="ts">
import { ref, toRef } from "vue";
import { useCardInteraction } from "../composables/useCardInteraction";
import type { CardConfig } from "../data/cards";

const props = defineProps<{
  card: CardConfig;
  active: boolean;
}>();

const emit = defineEmits<{ toggle: [] }>();

const cardEl = ref<HTMLElement | null>(null);
const rotatorEl = ref<HTMLElement | null>(null);

useCardInteraction({
  card: cardEl,
  rotator: rotatorEl,
  active: toRef(props, "active"),
  onToggle: () => emit("toggle"),
});

// Snapshot once: state classes (interacting/active/returning) are managed
// imperatively by the composable, so the template's class list must never
// be re-patched by Vue.
const staticClass = props.card.mask ? "card masked" : "card";
const staticVars = {
  ...(props.card.mask ? { "--mask": `url("${props.card.mask}")` } : {}),
  ...props.card.vars,
};
</script>

<template>
  <div
    ref="cardEl"
    :class="staticClass"
    :data-rarity="card.rarity"
    :style="staticVars"
  >
    <div class="card__translater">
      <button
        ref="rotatorEl"
        class="card__rotator"
        type="button"
        :aria-label="`Inspect ${card.name}`"
      >
        <img
          class="card__front"
          :src="card.img"
          :alt="card.name"
          draggable="false"
          loading="lazy"
        />
        <div class="card__shine"></div>
        <div class="card__glare"></div>
      </button>
    </div>
  </div>
</template>
