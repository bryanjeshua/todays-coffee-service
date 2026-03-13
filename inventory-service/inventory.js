const inventory = {
  coffee_beans: 100,
  milk: 50,
  cups: 100,
};

function printInventory() {
  console.log(`coffee_beans: ${inventory.coffee_beans}`);
  console.log(`milk: ${inventory.milk}`);
  console.log(`cups: ${inventory.cups}`);
}

function hasEnoughInventory() {
  return inventory.coffee_beans >= 1 && inventory.milk >= 1 && inventory.cups >= 1;
}

function deductIngredients() {
  inventory.coffee_beans -= 1;
  inventory.milk -= 1;
  inventory.cups -= 1;
}

function getInventorySnapshot() {
  return { ...inventory };
}

module.exports = {
  inventory,
  printInventory,
  hasEnoughInventory,
  deductIngredients,
  getInventorySnapshot,
};
