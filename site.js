const BASE = {
  sideScheme: {
    name: '',
    threat: 3,
    counter: 0,
  },
  minion: {
    name: '',
    health: 3,
    tough: false,
    tough2: false,
    stunned: false,
    stunned2: false,
    confused: false,
    confused2: false,
    counter: 0,
  },
  ally: {
    name: '',
    health: 3,
    tough: false,
    tough2: false,
    stunned: false,
    stunned2: false,
    confused: false,
    confused2: false,
    counter: 0,
  },
  card: {
    name: '',
    counter: 3,
  },
  hero: {
    name: '',
    health: 10,
    tough: false,
    tough2: false,
    stunned: false,
    stunned2: false,
    confused: false,
    confused2: false,
    minions: [],
    allies: [],
    cards: [],
    counter: 0,
  },
  state: {
    villain: {
      name: '',
      health: 30,
      tough: false,
      tough2: false,
      stunned: false,
      stunned2: false,
      confused: false,
      confused2: false,
      minions: [],
      counter: 0,
    },
    mainScheme: {
      name: '',
      threat: 0,
      acceleration: 0,
      counter: 0,
    },
    sideSchemes: [],
    heroes: [],
    firstPlayer: 0,
  },
};

document.addEventListener('alpine:init', () => {
  const editModalRef = new bootstrap.Modal('#editModal');

  const deepCopy = (obj) => JSON.parse(JSON.stringify(obj));

  Alpine.data('mct', function () {
    return {
      // Constants
      maxHeroes: 4,

      // Data
      state: this.$persist(deepCopy(BASE.state)),
      edited: {},
      selector: null,
      selectorIndex: null,
      isNew: false,
      actionPrompted: false,

      // Computed
      isSolo() {
        return this.state.heroes.length === 1;
      },

      // Methods
      initHeroes(count) {
        for (let i = 0; i < count; i++) {
          this.state.heroes.push(deepCopy(BASE.hero));
        }
        this.state.firstPlayer = Math.floor(Math.random() * count);
      },
      addVillain() {
        this.addEntity((s) => s.villain.minions, BASE.minion);
      },
      addSideScheme() {
        this.addEntity((s) => s.sideSchemes, BASE.sideScheme);
      },
      addMinion(heroIndex) {
        this.addEntity((s) => s.heroes[heroIndex].minions, BASE.minion);
      },
      addAlly(heroIndex) {
        this.addEntity((s) => s.heroes[heroIndex].allies, BASE.ally);
      },
      addCard(heroIndex) {
        this.addEntity((s) => s.heroes[heroIndex].cards, BASE.card);
      },
      addEntity(selector, template) {
        this.selector = selector;
        this.selectorIndex = null;
        this.isNew = true;
        this.edited = deepCopy(template);
        this.actionPrompted = false;
        editModalRef.show();
      },
      edit(selector, selectorIndex = null) {
        const collection = selector(this.state);
        const target = selectorIndex === null ? collection : collection?.[selectorIndex];
        if (!target) return;
        this.selector = selector;
        this.selectorIndex = selectorIndex;
        this.isNew = false;
        this.edited = deepCopy(target);
        this.actionPrompted = false;
        editModalRef.show();
      },
      saveEdit() {
        const collection = this.selector ? this.selector(this.state) : null;
        if (!collection) return;
        if (this.isNew) {
          const list = collection;
          if (!Array.isArray(list)) return;
          list.push(deepCopy(this.edited));
        } else if (this.selectorIndex !== null) {
          if (!Array.isArray(collection) || !collection[this.selectorIndex]) return;
          collection.splice(this.selectorIndex, 1, deepCopy(this.edited));
        } else {
          const target = collection;
          Object.keys(target).forEach((key) => delete target[key]);
          Object.assign(target, deepCopy(this.edited));
        }
        editModalRef.hide();
      },
      cancelEdit() {
        editModalRef.hide();
      },
      clearEdit() {
        this.edited = {};
        this.selector = null;
        this.selectorIndex = null;
        this.isNew = false;
        this.actionPrompted = false;
      },
      editDecrease(prop) {
        if (!(prop in this.edited)) return;
        this.edited[prop] = Math.max(0, this.edited[prop] - 1);
      },
      editIncrease(prop) {
        if (!(prop in this.edited)) return;
        this.edited[prop]++;
      },
      editBlur(prop) {
        const safeValue = Math.max(0, Math.floor(this.edited[prop]) || 0);
        this.edited[prop] = null;
        this.edited[prop] = safeValue;
      },
      editDelete() {
        if (this.isNew || this.selectorIndex === null) return;
        if (!this.actionPrompted) {
          this.actionPrompted = true;
          return;
        }
        this.selector(this.state).splice(this.selectorIndex, 1);
        editModalRef.hide();
      },
      cycle() {
        this.state.firstPlayer = (this.state.firstPlayer + 1) % this.state.heroes.length;
      },
      reset() {
        const response = prompt('Reset game? Type "y" to continue.') || '';
        if (response.trim().toLowerCase() !== 'y') return;
        this.state = deepCopy(BASE.state);
        this.clearEdit();
      },
      statusActive(item) {
        return item.tough || item.tough2 || item.stunned || item.stunned2 || item.confused || item.confused2;
      },

      // Initialization
      init() {
        document.getElementById('editModal')?.addEventListener('hidden.bs.modal', () => this.clearEdit());
        const ps = new PubSub({
          host: 'wss://pubsub.h.kvn.pt',
          appKey: 'champions',
          getData: () => this.state,
          setData: (data) => {
            this.state = data;
          },
        });
        this.$watch('state', ps.pub);
      },
    };
  });
});
