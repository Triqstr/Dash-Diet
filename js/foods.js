// Food list for the My Diet Helper.
// Foods come from the BC Renal "Diabetes Kidney-Friendly Grocery List" (2012)
// plus a few common DASH foods. Nutrition numbers are approximate USDA averages
// per serving, rounded. They are estimates, not label values.
//
// Fields:
//   id, name, group (grain | starch | veg | fruit | dairy | meat | nuts | fat | sweet)
//   qty + unit : one serving (unit: cup, slice, piece, oz, egg, tsp, tbsp, item)
//   kcal, carb (g), na (sodium mg) : per serving
//   measure : how to picture the amount (deck, checkbook, fist, dice ...)
//   kidney  : "ok" | "limit" | "avoid"  (from the grocery list)
//   maxMeal : most servings in one meal (kidney list caps), optional
//   note    : shown under the food

window.GROUPS = [
  { id: "meat",  label: "Meat, fish, eggs", short: "Protein" },
  { id: "veg",   label: "Vegetables", short: "Veg" },
  { id: "grain", label: "Grains", short: "Grains" },
  { id: "starch",label: "Starchy vegetables", short: "Starchy" },
  { id: "fruit", label: "Fruit", short: "Fruit" },
  { id: "dairy", label: "Dairy", short: "Dairy" },
  { id: "fat",   label: "Fats and oils", short: "Fats" },
  { id: "nuts",  label: "Nuts, seeds, beans", short: "Nuts/beans" },
  { id: "sweet", label: "Sweets", short: "Sweets" },
  { id: "drink", label: "Drinks", short: "Drinks" },
];

window.FOODS = [
  // Meat, fish, eggs: serving = 1 oz cooked. Shown by size, not weight.
  { id: "chicken", name: "Chicken breast, skinless", group: "meat", qty: 1, unit: "oz", kcal: 47, carb: 0, na: 21, measure: "deck", kidney: "ok", note: "Buy plain, not \"seasoned\" (added phosphorus and salt)." },
  { id: "chicken_thigh", name: "Chicken thigh, skinless", group: "meat", qty: 1, unit: "oz", kcal: 55, carb: 0, na: 30, measure: "deck", kidney: "ok" },
  { id: "turkey", name: "Turkey breast", group: "meat", qty: 1, unit: "oz", kcal: 45, carb: 0, na: 28, measure: "deck", kidney: "ok" },
  { id: "ground_turkey", name: "Ground turkey, lean", group: "meat", qty: 1, unit: "oz", kcal: 55, carb: 0, na: 25, measure: "patty", kidney: "ok" },
  { id: "beef", name: "Beef, lean steak (sirloin)", group: "meat", qty: 1, unit: "oz", kcal: 53, carb: 0, na: 18, measure: "deck", kidney: "ok" },
  { id: "ground_beef", name: "Ground beef, 90% lean", group: "meat", qty: 1, unit: "oz", kcal: 62, carb: 0, na: 22, measure: "patty", kidney: "ok" },
  { id: "pork", name: "Pork loin or chop", group: "meat", qty: 1, unit: "oz", kcal: 55, carb: 0, na: 16, measure: "deck", kidney: "ok" },
  { id: "lamb", name: "Lamb, lean", group: "meat", qty: 1, unit: "oz", kcal: 58, carb: 0, na: 22, measure: "deck", kidney: "ok" },
  { id: "veal", name: "Veal", group: "meat", qty: 1, unit: "oz", kcal: 50, carb: 0, na: 25, measure: "deck", kidney: "ok" },
  { id: "game", name: "Game meat (venison)", group: "meat", qty: 1, unit: "oz", kcal: 45, carb: 0, na: 15, measure: "deck", kidney: "ok" },
  { id: "duck", name: "Duck, skinless", group: "meat", qty: 1, unit: "oz", kcal: 57, carb: 0, na: 18, measure: "deck", kidney: "ok" },
  { id: "white_fish", name: "White fish (cod, tilapia, sole)", group: "meat", qty: 1, unit: "oz", kcal: 30, carb: 0, na: 22, measure: "checkbook", kidney: "ok", note: "Fresh is best. Some frozen fish has added phosphorus." },
  { id: "salmon", name: "Salmon, fresh", group: "meat", qty: 1, unit: "oz", kcal: 58, carb: 0, na: 18, measure: "checkbook", kidney: "ok" },
  { id: "shrimp", name: "Shrimp", group: "meat", qty: 1, unit: "oz", kcal: 28, carb: 0, na: 95, measure: "shrimp", kidney: "ok", note: "Check frozen shrimp for added phosphorus and salt." },
  { id: "tuna", name: "Tuna, low-sodium canned", group: "meat", qty: 1, unit: "oz", kcal: 33, carb: 0, na: 30, measure: "can", kidney: "ok" },
  { id: "canned_salmon", name: "Salmon, no-salt-added canned", group: "meat", qty: 1, unit: "oz", kcal: 40, carb: 0, na: 25, measure: "can", kidney: "ok", note: "Leave out the bones (high in phosphorus)." },
  { id: "eggs", name: "Eggs", group: "meat", qty: 1, unit: "egg", kcal: 72, carb: 0.4, na: 71, measure: "egg", kidney: "ok" },
  { id: "egg_whites", name: "Egg whites", group: "meat", qty: 1, unit: "egg", kcal: 34, carb: 0.5, na: 110, measure: "whites", kidney: "ok", note: "Low in phosphorus. 2 whites count as 1 oz." },
  { id: "tofu", name: "Tofu, firm", group: "meat", qty: 0.25, unit: "cup", kcal: 90, carb: 2, na: 9, measure: "cup", kidney: "ok", note: "Firm tofu: ¼ cup has about as much protein as 1½ oz of meat." },

  // Vegetables: serving = 1/2 cup cooked or cut up, 1 cup raw leafy.
  { id: "green_beans", name: "Green beans", group: "veg", qty: 0.5, unit: "cup", kcal: 22, carb: 5, na: 3, measure: "cup", kidney: "ok" },
  { id: "broccoli", name: "Broccoli", group: "veg", qty: 0.5, unit: "cup", kcal: 15, carb: 3, na: 15, measure: "cup", kidney: "limit", maxMeal: 1, note: "Grocery list limit: 1/2 cup raw or 1/3 cup cooked." },
  { id: "cabbage", name: "Cabbage (green, red, napa)", group: "veg", qty: 0.5, unit: "cup", kcal: 17, carb: 4, na: 6, measure: "cup", kidney: "ok" },
  { id: "carrots", name: "Carrots", group: "veg", qty: 0.5, unit: "cup", kcal: 27, carb: 6, na: 45, measure: "cup", kidney: "ok" },
  { id: "cauliflower", name: "Cauliflower", group: "veg", qty: 0.5, unit: "cup", kcal: 14, carb: 3, na: 9, measure: "cup", kidney: "ok" },
  { id: "celery", name: "Celery, fresh", group: "veg", qty: 0.5, unit: "cup", kcal: 8, carb: 2, na: 40, measure: "cup", kidney: "ok" },
  { id: "cucumber", name: "Cucumber", group: "veg", qty: 0.5, unit: "cup", kcal: 8, carb: 2, na: 1, measure: "cup", kidney: "ok" },
  { id: "eggplant", name: "Eggplant", group: "veg", qty: 0.5, unit: "cup", kcal: 17, carb: 4, na: 1, measure: "cup", kidney: "ok" },
  { id: "lettuce", name: "Lettuce (romaine, leaf, iceberg)", group: "veg", qty: 1, unit: "cup", kcal: 8, carb: 2, na: 4, measure: "cup", kidney: "ok" },
  { id: "arugula", name: "Arugula, raw", group: "veg", qty: 1, unit: "cup", kcal: 5, carb: 1, na: 5, measure: "cup", kidney: "ok" },
  { id: "spinach", name: "Spinach, raw", group: "veg", qty: 1, unit: "cup", kcal: 7, carb: 1, na: 24, measure: "cup", kidney: "ok", note: "Raw only on the grocery list." },
  { id: "kale", name: "Kale, cooked", group: "veg", qty: 0.5, unit: "cup", kcal: 18, carb: 4, na: 15, measure: "cup", kidney: "ok" },
  { id: "mushrooms", name: "Mushrooms, fresh", group: "veg", qty: 0.5, unit: "cup", kcal: 8, carb: 1.5, na: 2, measure: "cup", kidney: "ok" },
  { id: "onion", name: "Onions", group: "veg", qty: 0.5, unit: "cup", kcal: 32, carb: 7, na: 3, measure: "cup", kidney: "ok" },
  { id: "peppers", name: "Bell peppers", group: "veg", qty: 0.5, unit: "cup", kcal: 15, carb: 3.5, na: 2, measure: "cup", kidney: "ok" },
  { id: "zucchini", name: "Zucchini", group: "veg", qty: 0.5, unit: "cup", kcal: 10, carb: 2, na: 5, measure: "cup", kidney: "ok" },
  { id: "yellow_squash", name: "Yellow squash, cooked", group: "veg", qty: 0.5, unit: "cup", kcal: 18, carb: 4, na: 1, measure: "cup", kidney: "ok" },
  { id: "spaghetti_squash", name: "Spaghetti squash, cooked", group: "veg", qty: 0.5, unit: "cup", kcal: 21, carb: 5, na: 14, measure: "cup", kidney: "ok" },
  { id: "asparagus", name: "Asparagus, cooked", group: "veg", qty: 0.5, unit: "cup", kcal: 20, carb: 4, na: 13, measure: "cup", kidney: "ok" },
  { id: "okra", name: "Okra", group: "veg", qty: 0.5, unit: "cup", kcal: 18, carb: 4, na: 5, measure: "cup", kidney: "ok" },
  { id: "radish", name: "Radishes", group: "veg", qty: 0.5, unit: "cup", kcal: 9, carb: 2, na: 23, measure: "cup", kidney: "ok" },
  { id: "snow_peas", name: "Snow peas", group: "veg", qty: 0.5, unit: "cup", kcal: 34, carb: 6, na: 3, measure: "cup", kidney: "ok" },
  { id: "peas", name: "Green peas", group: "veg", qty: 0.5, unit: "cup", kcal: 62, carb: 11, na: 3, measure: "cup", kidney: "ok" },
  { id: "bean_sprouts", name: "Bean sprouts", group: "veg", qty: 0.5, unit: "cup", kcal: 16, carb: 3, na: 3, measure: "cup", kidney: "ok" },
  { id: "leeks", name: "Leeks", group: "veg", qty: 0.5, unit: "cup", kcal: 16, carb: 4, na: 5, measure: "cup", kidney: "ok" },
  { id: "beets", name: "Beets, canned (not pickled)", group: "veg", qty: 0.5, unit: "cup", kcal: 26, carb: 6, na: 165, measure: "cup", kidney: "ok" },
  { id: "water_chestnuts", name: "Water chestnuts, canned", group: "veg", qty: 0.5, unit: "cup", kcal: 35, carb: 9, na: 6, measure: "cup", kidney: "ok" },
  { id: "pumpkin", name: "Pumpkin, canned", group: "veg", qty: 0.5, unit: "cup", kcal: 42, carb: 10, na: 6, measure: "cup", kidney: "ok" },
  { id: "tomato", name: "Tomatoes", group: "veg", qty: 0.5, unit: "cup", kcal: 16, carb: 3.5, na: 5, measure: "cup", kidney: "limit", maxMeal: 1, note: "High in potassium. Keep to ½ cup chopped (about 1 small tomato) a meal." },

  // Grains: serving = 1 slice bread or 1/2 cup cooked.
  { id: "ww_bread", name: "Whole wheat bread", group: "grain", qty: 1, unit: "slice", kcal: 80, carb: 14, na: 140, measure: "slice", kidney: "ok" },
  { id: "white_bread", name: "White bread", group: "grain", qty: 1, unit: "slice", kcal: 75, carb: 14, na: 140, measure: "slice", kidney: "ok", note: "Pick a brand with no \"phosphate\" in the ingredients." },
  { id: "multigrain_bread", name: "Multigrain bread", group: "grain", qty: 1, unit: "slice", kcal: 75, carb: 13, na: 130, measure: "slice", kidney: "ok" },
  { id: "dinner_roll", name: "Dinner roll or baguette", group: "grain", qty: 1, unit: "piece", kcal: 85, carb: 15, na: 150, measure: "roll", kidney: "ok" },
  { id: "bagel", name: "Bagel", group: "grain", qty: 0.25, unit: "piece", kcal: 70, carb: 14, na: 110, measure: "bagel", kidney: "ok", note: "A whole bagel is about 4 grain servings." },
  { id: "rice", name: "Rice, white or brown", group: "grain", qty: 0.5, unit: "cup", kcal: 108, carb: 22, na: 1, measure: "cup", kidney: "ok" },
  { id: "pasta", name: "Pasta, plain", group: "grain", qty: 0.5, unit: "cup", kcal: 110, carb: 21.5, na: 1, measure: "cup", kidney: "ok", note: "Avoid seasoned packaged mixes." },
  { id: "barley", name: "Barley", group: "grain", qty: 0.5, unit: "cup", kcal: 97, carb: 22, na: 2, measure: "cup", kidney: "ok" },
  { id: "couscous", name: "Couscous", group: "grain", qty: 0.5, unit: "cup", kcal: 88, carb: 18, na: 4, measure: "cup", kidney: "ok" },
  { id: "rice_noodles", name: "Rice noodles", group: "grain", qty: 0.5, unit: "cup", kcal: 95, carb: 21, na: 17, measure: "cup", kidney: "ok" },
  { id: "oatmeal", name: "Oatmeal, cooked", group: "grain", qty: 0.5, unit: "cup", kcal: 83, carb: 14, na: 5, measure: "cup", kidney: "ok" },
  { id: "flour_tortilla", name: "Flour tortilla, 6 inch", group: "grain", qty: 1, unit: "piece", kcal: 100, carb: 16, na: 200, measure: "tortilla", kidney: "ok", note: "Many flour tortillas use phosphate leavening. Pick ones with no \"phosphate\" in the ingredients." },
  { id: "corn_tortilla", name: "Corn tortilla, 6 inch", group: "grain", qty: 1, unit: "piece", kcal: 52, carb: 11, na: 10, measure: "tortilla", kidney: "ok" },

  // Starchy vegetables count against the grain servings (they carry as many carbs).
  { id: "corn", name: "Corn (fresh, frozen, no-salt canned)", group: "starch", qty: 0.5, unit: "cup", kcal: 70, carb: 15, na: 1, measure: "cup", kidney: "ok" },
  { id: "potato", name: "Potato, double-boiled", group: "starch", qty: 0.5, unit: "cup", kcal: 68, carb: 15, na: 5, measure: "cup", kidney: "limit", maxMeal: 1, note: "Double-boil to lower potassium. Keep to 1/2 cup." },

  // Fruit: serving = 1 medium or 1/2 cup.
  { id: "apple", name: "Apple, with skin", group: "fruit", qty: 1, unit: "piece", kcal: 77, carb: 21, na: 1, measure: "small", kidney: "ok" },
  { id: "applesauce", name: "Applesauce, unsweetened", group: "fruit", qty: 0.5, unit: "cup", kcal: 51, carb: 14, na: 2, measure: "cup", kidney: "ok" },
  { id: "blueberries", name: "Blueberries", group: "fruit", qty: 0.5, unit: "cup", kcal: 42, carb: 11, na: 1, measure: "cup", kidney: "ok" },
  { id: "strawberries", name: "Strawberries", group: "fruit", qty: 0.5, unit: "cup", kcal: 27, carb: 6.5, na: 1, measure: "cup", kidney: "ok" },
  { id: "raspberries", name: "Raspberries", group: "fruit", qty: 0.5, unit: "cup", kcal: 32, carb: 7, na: 1, measure: "cup", kidney: "ok" },
  { id: "blackberries", name: "Blackberries", group: "fruit", qty: 0.5, unit: "cup", kcal: 31, carb: 7, na: 1, measure: "cup", kidney: "ok" },
  { id: "grapes", name: "Grapes", group: "fruit", qty: 15, unit: "item", kcal: 52, carb: 14, na: 2, measure: "count", kidney: "ok" },
  { id: "cherries", name: "Cherries", group: "fruit", qty: 10, unit: "item", kcal: 51, carb: 13, na: 0, measure: "count", kidney: "ok" },
  { id: "canned_pears", name: "Pears, canned, drained", group: "fruit", qty: 0.5, unit: "cup", kcal: 62, carb: 16, na: 5, measure: "cup", kidney: "ok", note: "Pick packed in juice or water, and drain off the liquid." },
  { id: "peach", name: "Peaches, canned, drained", group: "fruit", qty: 0.5, unit: "cup", kcal: 55, carb: 14, na: 5, measure: "cup", kidney: "ok", note: "Pick packed in juice or light syrup, and drain off the liquid." },
  { id: "pear", name: "Pear", group: "fruit", qty: 0.5, unit: "piece", kcal: 51, carb: 14, na: 1, measure: "medium", kidney: "ok" },
  { id: "pineapple", name: "Pineapple", group: "fruit", qty: 0.5, unit: "cup", kcal: 41, carb: 11, na: 1, measure: "cup", kidney: "ok" },
  { id: "watermelon", name: "Watermelon", group: "fruit", qty: 0.5, unit: "cup", kcal: 23, carb: 6, na: 1, measure: "cup", kidney: "ok" },
  { id: "plum", name: "Plum", group: "fruit", qty: 1, unit: "piece", kcal: 30, carb: 7.5, na: 0, measure: "medium", kidney: "ok" },
  { id: "tangerine", name: "Tangerine or mandarin", group: "fruit", qty: 1, unit: "piece", kcal: 47, carb: 12, na: 2, measure: "medium", kidney: "ok" },
  { id: "grapefruit", name: "Grapefruit", group: "fruit", qty: 0.5, unit: "piece", kcal: 52, carb: 13, na: 0, measure: "medium", kidney: "ok", note: "Some medicines must not be taken with grapefruit. Ask your pharmacist." },
  { id: "fruit_cocktail", name: "Fruit cocktail in juice, drained", group: "fruit", qty: 0.5, unit: "cup", kcal: 55, carb: 14, na: 5, measure: "cup", kidney: "ok" },
  { id: "raisins", name: "Raisins", group: "fruit", qty: 2, unit: "tbsp", kcal: 54, carb: 14, na: 2, measure: "tbsp", kidney: "limit", maxMeal: 1, note: "Dried fruit is high in potassium. Keep to 2 tbsp (a small palmful) and ask your dietitian." },
  { id: "apple_juice", name: "Apple or cranberry juice", group: "fruit", qty: 0.5, unit: "cup", kcal: 60, carb: 15, na: 5, measure: "cup", kidney: "limit", maxMeal: 1, note: "No more than 1/2 cup of juice a day." },
  { id: "banana", name: "Banana", group: "fruit", qty: 0.5, unit: "piece", kcal: 53, carb: 14, na: 1, measure: "medium", kidney: "avoid", note: "Not on the kidney-friendly list (high in potassium)." },
  { id: "orange", name: "Orange", group: "fruit", qty: 1, unit: "piece", kcal: 62, carb: 15, na: 0, measure: "medium", kidney: "avoid", note: "Not on the kidney-friendly list (high in potassium)." },

  // Dairy: kidney serving = 1/2 cup milk or yogurt, 1 oz cheese.
  { id: "milk", name: "Milk, 1% or skim", group: "dairy", qty: 0.5, unit: "cup", kcal: 51, carb: 6, na: 54, measure: "cup", kidney: "ok" },
  { id: "yogurt", name: "Yogurt, plain low-fat", group: "dairy", qty: 0.5, unit: "cup", kcal: 77, carb: 8.5, na: 85, measure: "cup", kidney: "ok" },
  { id: "greek_yogurt", name: "Greek yogurt, plain nonfat", group: "dairy", qty: 0.5, unit: "cup", kcal: 67, carb: 4.5, na: 40, measure: "cup", kidney: "ok" },
  { id: "cheese", name: "Cheese, lower fat (under 20% MF)", group: "dairy", qty: 1, unit: "oz", kcal: 75, carb: 1, na: 175, measure: "dice", kidney: "ok", note: "Cheese is salty. Count it in your sodium." },

  // Fats: serving = 1 tsp oil or margarine.
  { id: "olive_oil", name: "Olive or canola oil", group: "fat", qty: 1, unit: "tsp", kcal: 40, carb: 0, na: 0, measure: "tsp", kidney: "ok" },
  { id: "margarine", name: "Soft margarine (non-hydrogenated)", group: "fat", qty: 1, unit: "tsp", kcal: 34, carb: 0, na: 30, measure: "tsp", kidney: "ok" },
  { id: "mayo", name: "Light mayonnaise", group: "fat", qty: 1, unit: "tbsp", kcal: 50, carb: 1, na: 100, measure: "tbsp", kidney: "ok" },
  { id: "dressing", name: "Light salad dressing", group: "fat", qty: 2, unit: "tbsp", kcal: 40, carb: 3, na: 220, measure: "tbsp", kidney: "ok", note: "Pick the lowest-sodium one you can find." },

  // Nuts, seeds and beans: DASH counts these per week.
  { id: "peanut_butter", name: "Peanut butter, unsalted", group: "nuts", qty: 2, unit: "tbsp", kcal: 190, carb: 7, na: 5, measure: "tbsp", kidney: "limit", note: "Higher in potassium. Keep it small." },
  { id: "almonds", name: "Almonds, unsalted", group: "nuts", qty: 0.33, unit: "cup", kcal: 240, carb: 9, na: 0, measure: "cup", kidney: "limit", note: "Nuts are high in phosphorus. Check with your dietitian." },
  { id: "beans", name: "Dried beans or lentils, cooked", group: "nuts", qty: 0.5, unit: "cup", kcal: 115, carb: 20, na: 2, measure: "cup", kidney: "limit", note: "High in potassium and phosphorus." },

  // Sweets: DASH counts these per week.
  { id: "jam", name: "Jam, jelly or honey", group: "sweet", qty: 1, unit: "tbsp", kcal: 52, carb: 13, na: 5, measure: "tbsp", kidney: "ok" },
  { id: "sorbet", name: "Sorbet", group: "sweet", qty: 0.5, unit: "cup", kcal: 120, carb: 30, na: 15, measure: "cup", kidney: "ok" },
  { id: "coffee", name: "Coffee, black", group: "drink", qty: 1, unit: "cup", kcal: 2, carb: 0, na: 5, measure: "cup", kidney: "limit", note: "Grocery list: no more than 2 cups of coffee a day." },
  { id: "tea", name: "Tea, plain", group: "drink", qty: 1, unit: "cup", kcal: 2, carb: 0.7, na: 7, measure: "cup", kidney: "ok" },
  { id: "gelatin", name: "Gelatin, sugar-free", group: "sweet", qty: 0.5, unit: "cup", kcal: 10, carb: 1, na: 50, measure: "cup", kidney: "ok" },
];

// Recipe ideas built from foods on the grocery list. Seasonings (lemon, garlic,
// herbs, vinegar, pepper) are free and listed as extras: no salt added.
window.RECIPES = [
  { id: "lemon_chicken", name: "Lemon herb chicken, green beans and rice", foods: ["chicken", "green_beans", "rice", "olive_oil"], extras: "lemon, garlic, dried thyme, black pepper",
    steps: ["Rub chicken with oil, lemon zest, garlic and thyme.", "Bake at 400°F for 20 to 25 minutes, until 165°F inside.", "Steam the green beans and finish with a squeeze of lemon.", "Serve over rice."] },
  { id: "beef_broccoli", name: "Beef and broccoli over rice noodles", foods: ["beef", "broccoli", "peppers", "onion", "rice_noodles", "olive_oil"], extras: "garlic, fresh ginger, rice vinegar, chili flakes",
    steps: ["Slice beef thin. Sear in hot oil 2 minutes, then set aside.", "Stir-fry onion, peppers and broccoli 3 minutes with garlic and ginger.", "Return beef, add a splash of rice vinegar and water.", "Toss with soaked rice noodles. Skip soy sauce, it is very salty."] },
  { id: "turkey_wraps", name: "Turkey burger lettuce wraps and cucumber salad", foods: ["ground_turkey", "lettuce", "onion", "cucumber", "mayo"], extras: "garlic powder, dill, vinegar",
    steps: ["Mix turkey with garlic powder and a little chopped onion. Shape patties the size of your palm.", "Pan-cook 5 minutes a side, until 165°F.", "Wrap in big lettuce leaves with onion and a little mayo.", "Toss cucumber with vinegar and dill on the side."] },
  { id: "baked_cod", name: "Baked cod, roasted carrots and couscous", foods: ["white_fish", "carrots", "couscous", "olive_oil"], extras: "lemon, paprika, parsley",
    steps: ["Toss carrot sticks in half the oil and roast at 425°F for 20 minutes.", "Add cod to the pan, brush with the rest of the oil, dust with paprika.", "Roast 10 to 12 minutes more, until the fish flakes.", "Serve with couscous and lemon."] },
  { id: "veggie_scramble", name: "Veggie egg scramble with toast", foods: ["eggs", "peppers", "onion", "mushrooms", "spinach", "ww_bread", "margarine"], extras: "black pepper, chives",
    steps: ["Soften onion, peppers and mushrooms in a nonstick pan.", "Add spinach until it wilts.", "Pour in beaten eggs and stir gently until set.", "Serve with toast and a thin spread of margarine."] },
  { id: "pork_cabbage", name: "Pork chop with cabbage and apples", foods: ["pork", "cabbage", "apple", "onion", "olive_oil"], extras: "caraway seed, cider vinegar, black pepper",
    steps: ["Brown the pork chop in oil, 4 minutes a side, and set aside.", "Cook sliced onion and cabbage 8 minutes in the same pan.", "Add sliced apple, caraway and a splash of cider vinegar.", "Nestle the pork back in, cover and cook 5 minutes until 145°F."] },
  { id: "tuna_pasta", name: "Tuna pasta salad", foods: ["tuna", "pasta", "celery", "peppers", "mayo", "lettuce"], extras: "lemon, dill, black pepper",
    steps: ["Cook pasta and rinse it cool.", "Mix with drained low-sodium tuna, chopped celery and peppers.", "Stir in mayo, lemon and dill.", "Serve on a bed of lettuce."] },
  { id: "salmon_barley", name: "Salmon with asparagus and barley", foods: ["salmon", "asparagus", "barley", "olive_oil"], extras: "lemon, dill, garlic",
    steps: ["Simmer barley about 40 minutes, then drain.", "Lay salmon and asparagus on a sheet pan, brush with oil and garlic.", "Roast at 400°F for 12 to 15 minutes.", "Finish with lemon and dill."] },
  { id: "fried_rice", name: "Chicken fried rice, no soy sauce", foods: ["chicken", "eggs", "rice", "peas", "carrots", "onion", "olive_oil"], extras: "garlic, ginger, green onion, rice vinegar",
    steps: ["Use cold, day-old rice.", "Stir-fry diced chicken in oil until cooked, then set aside.", "Cook onion, carrots and peas 3 minutes. Push aside and scramble the egg.", "Add rice and chicken, season with garlic, ginger and a splash of rice vinegar."] },
  { id: "zucchini_pasta", name: "Chicken, zucchini and squash pasta", foods: ["chicken", "zucchini", "yellow_squash", "onion", "pasta", "olive_oil", "cheese"], extras: "garlic, basil, black pepper",
    steps: ["Cook pasta.", "Brown sliced chicken in oil, then add onion, zucchini and squash.", "Cook 5 minutes with garlic and basil.", "Toss with pasta and top with a little shredded cheese."] },
  { id: "berry_bowl", name: "Yogurt berry bowl", foods: ["greek_yogurt", "blueberries", "strawberries"], extras: "cinnamon, vanilla",
    steps: ["Spoon yogurt into a bowl.", "Top with berries, cinnamon and a drop of vanilla."] },
  { id: "shrimp_stirfry", name: "Shrimp and snow pea stir-fry", foods: ["shrimp", "snow_peas", "peppers", "bean_sprouts", "rice", "olive_oil"], extras: "garlic, ginger, lime, chili flakes",
    steps: ["Stir-fry garlic and ginger in oil 30 seconds.", "Add shrimp and cook 2 minutes until pink.", "Add snow peas, peppers and sprouts for 2 minutes.", "Finish with lime. Serve over rice."] },
  { id: "patty_mash", name: "Beef patty with cauliflower mash", foods: ["ground_beef", "cauliflower", "margarine", "green_beans"], extras: "garlic, black pepper, onion powder",
    steps: ["Boil cauliflower until soft, drain well, mash with margarine and garlic.", "Shape beef into a palm-size patty, season with onion powder and pepper.", "Pan-cook to 160°F inside.", "Serve with steamed green beans."] },
  { id: "chicken_salad", name: "Big chicken salad", foods: ["chicken", "lettuce", "cucumber", "peppers", "radish", "carrots", "dressing"], extras: "fresh herbs, vinegar",
    steps: ["Grill or bake the chicken and slice it.", "Pile lettuce with cucumber, peppers, radish and shredded carrot.", "Top with chicken and light dressing."] },
  { id: "oatmeal_bowl", name: "Apple cinnamon oatmeal with raisins", foods: ["oatmeal", "apple", "raisins", "milk"], extras: "cinnamon, nutmeg",
    steps: ["Cook oats in water.", "Stir in diced apple, raisins and cinnamon for the last 2 minutes.", "Pour milk over the top."] },
];

// Potassium, mg per serving above (approximate USDA FoodData Central values,
// rounded; checked again 2026-12-11). Meat is per cooked ounce. Potato is
// after double-boiling. Canned peaches and juice use the higher (undrained,
// apple juice) values to be safe.
(function () {
  const K = {
    chicken: 73, chicken_thigh: 72, turkey: 71, ground_turkey: 85, beef: 98, ground_beef: 103, pork: 110, lamb: 90, veal: 100,
    game: 94, duck: 71, white_fish: 70, salmon: 120, shrimp: 48, tuna: 51, canned_salmon: 93, eggs: 69, egg_whites: 108, tofu: 150,
    green_beans: 91, broccoli: 144, cabbage: 147, carrots: 183, cauliflower: 88, celery: 131, cucumber: 76, eggplant: 61, lettuce: 116,
    arugula: 74, spinach: 167, kale: 148, mushrooms: 111, onion: 117, peppers: 157, zucchini: 165, yellow_squash: 173, spaghetti_squash: 91,
    asparagus: 202, okra: 108, radish: 135, snow_peas: 192, peas: 217, bean_sprouts: 77, leeks: 46, beets: 126, water_chestnuts: 83,
    pumpkin: 252, tomato: 213,
    ww_bread: 81, multigrain_bread: 60, dinner_roll: 38, bagel: 25, rice: 40, pasta: 32, barley: 73, couscous: 45, rice_noodles: 4,
    oatmeal: 82, corn_tortilla: 48, corn: 179, potato: 150,
    apple: 159, applesauce: 92, blueberries: 57, strawberries: 127, raspberries: 93, blackberries: 117, grapes: 145, cherries: 150,
    peach: 160, pear: 103, pineapple: 90, watermelon: 85, plum: 104, tangerine: 146, grapefruit: 166, fruit_cocktail: 115,
    raisins: 135, apple_juice: 125, banana: 211, orange: 237,
    milk: 183, yogurt: 286, greek_yogurt: 160, cheese: 25,
    olive_oil: 0, margarine: 1, mayo: 3, dressing: 20,
    peanut_butter: 180, almonds: 352, beans: 360,
    jam: 10, sorbet: 50, gelatin: 0, coffee: 116, tea: 88,
  };
  // Fat and saturated fat, g per serving [fat, sat]. Unlisted foods: [0.2, 0].
  const FAT = {
    chicken: [1, 0.3], chicken_thigh: [2.5, 0.7], turkey: [0.5, 0.15], ground_turkey: [2.5, 0.7], beef: [2, 0.8], ground_beef: [3.3, 1.3],
    pork: [2, 0.7], lamb: [2.7, 1], veal: [1.5, 0.5], game: [0.8, 0.3], duck: [3.2, 1.2], white_fish: [0.3, 0.05], salmon: [2.3, 0.4],
    shrimp: [0.3, 0.1], tuna: [0.3, 0.1], canned_salmon: [1.7, 0.4], eggs: [5, 1.6], egg_whites: [0.1, 0], tofu: [2.7, 0.4],
    ww_bread: [1, 0.2], multigrain_bread: [1.1, 0.2], dinner_roll: [1.5, 0.4], bagel: [0.4, 0.1], rice: [0.4, 0.1], pasta: [0.6, 0.1],
    barley: [0.4, 0.1], couscous: [0.1, 0], rice_noodles: [0.2, 0], oatmeal: [1.8, 0.3], corn_tortilla: [0.7, 0.1], corn: [1, 0.15], potato: [0.1, 0],
    milk: [1.2, 0.8], yogurt: [1.9, 1.2], greek_yogurt: [0.4, 0.1], cheese: [4.5, 2.8],
    olive_oil: [4.5, 0.6], margarine: [3.8, 0.7], mayo: [4.9, 0.8], dressing: [3, 0.4],
    peanut_butter: [16, 3.3], almonds: [21, 1.6], beans: [0.4, 0.1], jam: [0, 0], sorbet: [0.1, 0], gelatin: [0, 0], coffee: [0, 0], tea: [0, 0],
  };
  // Phosphorus, mg per serving (approximate USDA values; meat per ounce). Labels often leave out added phosphorus.
  const PH = {
    chicken: 65, chicken_thigh: 60, turkey: 63, ground_turkey: 65, beef: 70, ground_beef: 60, pork: 70, lamb: 60, veal: 70, game: 63,
    duck: 57, white_fish: 39, salmon: 72, shrimp: 60, tuna: 46, canned_salmon: 70, eggs: 99, egg_whites: 10, tofu: 120,
    green_beans: 20, broccoli: 30, cabbage: 25, carrots: 23, cauliflower: 20, celery: 12, cucumber: 12, eggplant: 7, lettuce: 14, arugula: 10,
    spinach: 15, kale: 18, mushrooms: 30, onion: 23, peppers: 20, zucchini: 24, yellow_squash: 35, spaghetti_squash: 11, asparagus: 49,
    okra: 26, radish: 12, snow_peas: 44, peas: 94, bean_sprouts: 28, leeks: 9, beets: 15, water_chestnuts: 13, pumpkin: 43, tomato: 22,
    ww_bread: 57, multigrain_bread: 54, dinner_roll: 30, bagel: 25, rice: 55, pasta: 40, barley: 42, couscous: 20, rice_noodles: 18,
    oatmeal: 90, corn_tortilla: 80, corn: 65, potato: 30,
    apple: 15, applesauce: 7, blueberries: 9, strawberries: 18, raspberries: 18, blackberries: 16, grapes: 15, cherries: 14, peach: 14,
    pear: 10, pineapple: 7, watermelon: 8, plum: 10, tangerine: 18, grapefruit: 10, fruit_cocktail: 14, raisins: 18, apple_juice: 9,
    banana: 13, orange: 18, milk: 116, yogurt: 175, greek_yogurt: 153, cheese: 130,
    olive_oil: 0, margarine: 1, mayo: 2, dressing: 15, peanut_butter: 107, almonds: 230, beans: 126,
    jam: 1, sorbet: 10, gelatin: 0, coffee: 7, tea: 2,
  };
  window.FOODS.forEach(f => { f.ph = PH[f.id] != null ? PH[f.id] : 0; });
  // Protein, g per serving (approximate USDA values; meat per cooked ounce).
  const PRO = {
    chicken: 8.8, chicken_thigh: 7.4, turkey: 8.5, ground_turkey: 7.7, beef: 8.5, ground_beef: 7.4, pork: 8.2, lamb: 8, veal: 8.8,
    game: 8.6, duck: 6.7, white_fish: 6.5, salmon: 6.7, shrimp: 6.8, tuna: 7.2, canned_salmon: 7, eggs: 6.3, egg_whites: 7.2, tofu: 10,
    green_beans: 1.2, broccoli: 1.2, cabbage: 0.8, carrots: 0.6, cauliflower: 1.1, celery: 0.4, cucumber: 0.3, eggplant: 0.4, lettuce: 0.6,
    arugula: 0.5, spinach: 0.9, kale: 1.2, mushrooms: 1.1, onion: 0.9, peppers: 0.7, zucchini: 0.7, yellow_squash: 0.8, spaghetti_squash: 0.5,
    asparagus: 2.2, okra: 1.5, radish: 0.4, snow_peas: 2.6, peas: 4.1, bean_sprouts: 1.6, leeks: 0.4, beets: 0.8, water_chestnuts: 0.6,
    pumpkin: 1.3, tomato: 0.8,
    ww_bread: 4, multigrain_bread: 3.5, dinner_roll: 2.5, bagel: 2.5, rice: 2.2, pasta: 4, barley: 1.8, couscous: 3, rice_noodles: 0.8,
    oatmeal: 3, corn_tortilla: 1.4, corn: 2.8, potato: 1.3,
    apple: 0.4, applesauce: 0.2, blueberries: 0.5, strawberries: 0.6, raspberries: 0.7, blackberries: 1, grapes: 0.5, cherries: 0.7,
    peach: 0.8, pear: 0.3, pineapple: 0.4, watermelon: 0.5, plum: 0.5, tangerine: 0.7, grapefruit: 0.9, fruit_cocktail: 0.5, raisins: 0.6,
    apple_juice: 0.1, banana: 0.6, orange: 1.2, milk: 4.1, yogurt: 6.4, greek_yogurt: 11.6, cheese: 6.9,
    olive_oil: 0, margarine: 0, mayo: 0.1, dressing: 0.1, peanut_butter: 7, almonds: 10, beans: 7.7,
    jam: 0, sorbet: 0.2, gelatin: 1, coffee: 0.3, tea: 0,
  };
  // Fluid in cups per serving (drinks, milk, juice, and foods that melt)
  const FL = { coffee: 1, tea: 1, milk: 0.5, apple_juice: 0.5, sorbet: 0.5, gelatin: 0.5 };
  window.FOODS.forEach(f => { f.fl = FL[f.id] || 0; });
  // Weight in grams of one serving as listed above (USDA, approximate), for "Show as" grams/ounces
  const GW = {
    eggs: 50, egg_whites: 66, tofu: 63, green_beans: 63, broccoli: 78, cabbage: 75, carrots: 78, cauliflower: 62, celery: 51,
    cucumber: 52, eggplant: 50, lettuce: 47, arugula: 20, spinach: 30, kale: 59, mushrooms: 78, onion: 80, peppers: 75,
    zucchini: 90, yellow_squash: 90, spaghetti_squash: 78, asparagus: 90, okra: 80, radish: 58, snow_peas: 80, peas: 80,
    bean_sprouts: 52, leeks: 52, beets: 85, water_chestnuts: 70, pumpkin: 123, tomato: 90,
    ww_bread: 28, multigrain_bread: 26, dinner_roll: 28, bagel: 26, rice: 79, pasta: 70, barley: 79, couscous: 79,
    rice_noodles: 88, oatmeal: 117, corn_tortilla: 26, corn: 82, potato: 78,
    apple: 149, applesauce: 122, blueberries: 74, strawberries: 76, raspberries: 62, blackberries: 72, grapes: 75, cherries: 68,
    peach: 124, pear: 89, pineapple: 82, watermelon: 76, plum: 66, tangerine: 88, grapefruit: 123, fruit_cocktail: 124,
    raisins: 18, apple_juice: 124, banana: 59, orange: 131, milk: 122, yogurt: 123, greek_yogurt: 113,
    olive_oil: 4.5, margarine: 4.7, mayo: 14, dressing: 30, peanut_butter: 32, almonds: 48, beans: 88, jam: 20,
    sorbet: 97, gelatin: 135,
  };
  // Cups when cut up, for one serving of a whole fruit or a counted food
  const CUPEQ = { apple: 1.25, pear: 0.6, plum: 0.5, tangerine: 0.75, grapefruit: 0.5, banana: 0.4, orange: 0.75, grapes: 0.5, cherries: 0.5 };
  window.FOODS.forEach(f => { if (GW[f.id]) f.gw = GW[f.id]; if (CUPEQ[f.id]) f.cupEq = CUPEQ[f.id]; });
  window.FOODS.forEach(f => { f.pro = PRO[f.id] != null ? PRO[f.id] : 0; });
  window.FOODS.forEach(f => { f.k = K[f.id] != null ? K[f.id] : 0; const t = FAT[f.id] || [0.2, 0]; f.fat = t[0]; f.sat = t[1]; });
  // Foods added later: [potassium mg, phosphorus mg, protein g, fat g, sat g, grams] per serving (USDA, approximate)
  const MORE = { white_bread: [30, 28, 2.6, 1, 0.2, 28], flour_tortilla: [50, 40, 2.7, 2.3, 0.6, 32], canned_pears: [119, 15, 0.4, 0.1, 0, 124] };
  window.FOODS.forEach(f => { const m = MORE[f.id]; if (m) { [f.k, f.ph, f.pro, f.fat, f.sat, f.gw] = m; } });
  // "Preferred" foods: lower in potassium and phosphorus (from the person's kidney food list)
  const PREF = ["rice", "pasta", "rice_noodles", "couscous", "white_bread", "flour_tortilla",
    "cabbage", "green_beans", "cauliflower", "cucumber", "peppers", "onion", "zucchini", "yellow_squash",
    "apple", "blueberries", "strawberries", "raspberries", "blackberries", "grapes", "pear", "pineapple", "peach", "canned_pears"];
  // Preferred foods for the other conditions (plain DASH when none is ticked).
  // Diabetes: ADA plate method (non-starchy vegetables, whole grains, whole fruit, lean protein, beans, nuts).
  // Lymphedema: fresh, low-salt, unprocessed foods, lean protein, whole grains (lymphedema diet guides).
  // DASH: NHLBI (vegetables, fruit, whole grains, low-fat dairy, fish, poultry, beans, nuts, vegetable oils).
  const LEAN = ["chicken", "turkey", "white_fish", "salmon", "tuna", "canned_salmon", "shrimp", "eggs", "egg_whites", "tofu"];
  const WHOLE = ["ww_bread", "multigrain_bread", "barley", "oatmeal", "corn_tortilla"];
  const BERRY = ["apple", "blueberries", "strawberries", "raspberries", "blackberries", "cherries", "pear", "peach", "plum", "tangerine", "grapefruit", "orange"];
  const VEG = window.FOODS.filter(f => f.group === "veg").map(f => f.id);
  const PREFS = {
    kidney: PREF,
    diabetes: [...LEAN, ...VEG.filter(id => !["peas", "pumpkin"].includes(id)), ...WHOLE, ...BERRY, "milk", "greek_yogurt", "beans", "almonds", "peanut_butter", "olive_oil"],
    lymph: [...LEAN.filter(id => id !== "shrimp"), ...VEG.filter(id => id !== "beets"), ...WHOLE, ...BERRY, "grapes", "pineapple", "watermelon", "banana", "milk", "greek_yogurt", "beans", "almonds", "olive_oil"],
    dash: [...LEAN, ...VEG, ...WHOLE, ...BERRY, "grapes", "pineapple", "watermelon", "banana", "raisins", "milk", "yogurt", "greek_yogurt", "beans", "almonds", "peanut_butter", "olive_oil", "margarine"],
  };
  // Not preferred for a condition even when the kidney list has it (kidney list wins otherwise)
  const NOTPREF = { diabetes: ["apple_juice", "fruit_cocktail", "raisins", "applesauce", "jam", "sorbet", "gelatin"], lymph: window.FOODS.filter(f => f.na > 140).map(f => f.id) };
  // Canned foods to drain and rinse when watching salt (rinsing removes about a third of the salt).
  // "always": sold canned on this list; "if": often bought canned.
  const RINSE = { tuna: "always", canned_salmon: "always", beets: "always", water_chestnuts: "always",
    beans: "if", corn: "if", green_beans: "if", peas: "if", carrots: "if", mushrooms: "if", asparagus: "if", spinach: "if", pumpkin: "no" };
  window.FOODS.forEach(f => { if (RINSE[f.id]) f.rinse = RINSE[f.id]; });
  // Salt-free seasonings and flavorings: grocery items only (not meal foods, no nutrition counted).
  window.EXTRAS = [
    ["garlic", "Garlic", "Fresh, or jarred minced. Not garlic salt."], ["garlic_powder", "Garlic powder", "Not garlic salt."], ["onion_powder", "Onion powder", "Not onion salt."],
    ["black_pepper", "Black pepper", ""], ["cumin", "Cumin, ground", ""], ["chili_powder", "Chili powder", "Pick one with no salt in the ingredients."],
    ["paprika", "Paprika", ""], ["oregano", "Oregano, dried", ""], ["basil", "Basil", "Fresh or dried."], ["thyme", "Thyme", ""], ["rosemary", "Rosemary", ""],
    ["dill", "Dill", ""], ["ginger", "Ginger", "Fresh or ground."], ["cinnamon", "Cinnamon", ""], ["turmeric", "Turmeric", ""], ["red_pepper_flakes", "Red pepper flakes", ""],
    ["cilantro", "Cilantro, fresh", ""], ["parsley", "Parsley, fresh", ""], ["limes", "Limes", ""], ["lemons", "Lemons", ""], ["vinegar", "Vinegar", "Cider, red wine or balsamic."],
    ["salt_free_blend", "Salt-free seasoning blend", "Mrs. Dash or Great Value salt-free. Not salt substitutes like NoSalt or Nu-Salt: they're potassium."],
  ].map(([id, name, note]) => ({ id: "sx_" + id, name, note, extra: true }));
  window.FOODS.forEach(f => { f.pref = {}; Object.keys(PREFS).forEach(c => { if (PREFS[c].includes(f.id)) f.pref[c] = true; }); Object.keys(NOTPREF).forEach(c => { if (NOTPREF[c].includes(f.id)) f.pref["no_" + c] = true; }); });
})();
