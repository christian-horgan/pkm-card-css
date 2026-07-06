<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import PokemonCard from "./components/PokemonCard.vue";
import { cards } from "./data/cards";

const activeId = ref<string | null>(null);

const toggle = (id: string) => {
  activeId.value = activeId.value === id ? null : id;
};

const dismiss = () => {
  activeId.value = null;
};

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === "Escape") dismiss();
};

onMounted(() => window.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown));
</script>

<template>
  <main>
    <header class="page-header">
      <h1>Pokémon Card Showcase</h1>
      <p>Hover a card to tilt it — click to pull it in for a closer look.</p>
    </header>

    <div class="card-grid">
      <figure v-for="c in cards" :key="c.id" class="card-slot">
        <PokemonCard
          :card="c"
          :active="activeId === c.id"
          @toggle="toggle(c.id)"
        />
        <figcaption class="card-caption">
          <strong>{{ c.name }}</strong>
          <span>{{ c.subtitle }}</span>
        </figcaption>
      </figure>
    </div>

    <Transition name="fade">
      <div
        v-if="activeId"
        class="backdrop"
        aria-hidden="true"
        @click="dismiss"
      ></div>
    </Transition>
  </main>
</template>
