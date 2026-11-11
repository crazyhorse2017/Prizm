/* =========================================================
   COLOR CATALOG
   catalog.js
========================================================= */


/* =========================================================
   COLOR DATASET
========================================================= */

// Full Dataset Provided by User
        const colorData = [
            {"name": "Cherry Rose", "hex": "#AB274F"},
            {"name": "Molten Lava", "hex": "#7C0902"},
            {"name": "Vibrant Coral", "hex": "#FE6F5E"},
            {"name": "Blushed Brick", "hex": "#BF4F51"},
            {"name": "Dark Garnet", "hex": "#660000"},
            {"name": "Bubblegum Pink", "hex": "#FB607F"},
            {"name": "Burgundy", "hex": "#800020"},
            {"name": "Electric Red", "hex": "#FF0800"},
            {"name": "Powder Blush", "hex": "#FDBCB4"},
            {"name": "Intense Cherry", "hex": "#C51E3A"},
            {"name": "Deep Crimson", "hex": "#960018"},
            {"name": "Magenta Bloom", "hex": "#DE3163"},
            {"name": "Burnt Tangerine", "hex": "#E23D28"},
            {"name": "Night Bordeaux", "hex": "#58111A"},
            {"name": "Fiery Terracotta", "hex": "#E44D2E"},
            {"name": "Dark Amaranth", "hex": "#7F1734"},
            {"name": "Blazing Flame", "hex": "#FF3800"},
            {"name": "Sweet Salmon", "hex": "#F88379"},
            {"name": "Burnt Rose", "hex": "#893F45"},
            {"name": "Mahogany Red", "hex": "#B31B1B"},
            {"name": "Classic Crimson", "hex": "#DC143C"},
            {"name": "Blood Red", "hex": "#8B0000"},
            {"name": "Dark Wine", "hex": "#801818"},
            {"name": "Brick Red", "hex": "#B22222"},
            {"name": "Flag Red", "hex": "#CE2029"},
            {"name": "Hot Fuchsia", "hex": "#FF004F"},
            {"name": "Bitter Chocolate", "hex": "#733635"},
            {"name": "Strawberry Red", "hex": "#ED2939"},
            {"name": "Lobster Pink", "hex": "#CD5C5C"},
            {"name": "Rosy Copper", "hex": "#D05340"},
            {"name": "Light Coral", "hex": "#F08080"},
            {"name": "Grapefruit Pink", "hex": "#FF7F7F"},
            {"name": "Ruby Red", "hex": "#A50021"},
            {"name": "Burnt Orange", "hex": "#C04000"},
            {"name": "Maroon", "hex": "#800000"},
            {"name": "Soft Blush", "hex": "#FFE4E1"},
            {"name": "Pure Red", "hex": "#FE0000"},
            {"name": "Dusty Rose", "hex": "#C08081"},
            {"name": "Crushed Berry", "hex": "#841617"},
            {"name": "Oxblood", "hex": "#990000"},
            {"name": "Tomato Jam", "hex": "#CC3333"},
            {"name": "Pastel Pink", "hex": "#FFC0CB"},
            {"name": "Scarlet Rush", "hex": "#DC343B"},
            {"name": "Red", "hex": "#FF0000"},
            {"name": "Brown Red", "hex": "#A52A2A"},
            {"name": "Racing Red", "hex": "#ED1B24"},
            {"name": "Watermelon", "hex": "#EE204E"},
            {"name": "Lipstick Red", "hex": "#F2003C"},
            {"name": "Carmine", "hex": "#C40234"},
            {"name": "Punch Red", "hex": "#ED2839"},
            {"name": "Primary Scarlet", "hex": "#E60026"},
            {"name": "Neon Pink", "hex": "#FF0080"},
            {"name": "Chocolate Plum", "hex": "#674846"},
            {"name": "Rosewood", "hex": "#C21E56"},
            {"name": "Smoky Rose", "hex": "#905D5D"},
            {"name": "Dusty Mauve", "hex": "#AB4E52"},
            {"name": "Black Cherry", "hex": "#65000B"},
            {"name": "Rosy Taupe", "hex": "#BC8F8F"},
            {"name": "Rusty Spice", "hex": "#B7410E"},
            {"name": "Raspberry", "hex": "#DA2C43"},
            {"name": "Salmon", "hex": "#FA8072"},
            {"name": "Cotton Candy", "hex": "#FF91A4"},
            {"name": "Scarlet Fire", "hex": "#FF2400"},
            {"name": "Spicy Orange", "hex": "#D44500"},
            {"name": "Cotton Rose", "hex": "#F4C2C2"},
            {"name": "Tomato", "hex": "#FF6347"},
            {"name": "Inferno", "hex": "#A91101"},
            {"name": "Cinnabar", "hex": "#E34234"},
            {"name": "Wine Plum", "hex": "#722F37"},
            {"name": "Flame Orange", "hex": "#FF4F00"},
            {"name": "Burnt Caramel", "hex": "#C46210"},
            {"name": "Amber Gold", "hex": "#FFBF00"},
            {"name": "Peach Fuzz", "hex": "#FBCEB1"},
            {"name": "Tangerine Dream", "hex": "#FF9966"},
            {"name": "Chocolate Brown", "hex": "#964B00"},
            {"name": "Autumn Ember", "hex": "#BF5700"},
            {"name": "Golden Apricot", "hex": "#E09540"},
            {"name": "Carrot Orange", "hex": "#ED9121"},
            {"name": "Champagne Mist", "hex": "#F7E7CE"},
            {"name": "Coral Glow", "hex": "#FF7F50"},
            {"name": "Dark Orange", "hex": "#FF8C00"},
            {"name": "Desert Sand", "hex": "#EDC9AF"},
            {"name": "Brick Ember", "hex": "#BA160C"},
            {"name": "Spicy Paprika", "hex": "#E25822"},
            {"name": "Tiger Flame", "hex": "#FE5A1D"},
            {"name": "Gold", "hex": "#FFD700"},
            {"name": "Molten Orange", "hex": "#F04A00"},
            {"name": "Goldenrod", "hex": "#DAA520"},
            {"name": "Honey Bronze", "hex": "#E8AC41"},
            {"name": "Soft Apricot", "hex": "#FED8B1"},
            {"name": "Atomic Tangerine", "hex": "#FF7538"},
            {"name": "Blaze Orange", "hex": "#FF5800"},
            {"name": "Amber Glow", "hex": "#FFA000"},
            {"name": "Orange", "hex": "#FFA500"},
            {"name": "Vivid Tangerine", "hex": "#FF8000"},
            {"name": "Papaya Whip", "hex": "#FFEFD5"},
            {"name": "Light Apricot", "hex": "#FFE5B4"},
            {"name": "Toasted Almond", "hex": "#D99058"},
            {"name": "Cayenne Red", "hex": "#EC5800"},
            {"name": "Deep Saffron", "hex": "#FF8F00"},
            {"name": "Pumpkin Spice", "hex": "#FF7518"},
            {"name": "Harvest Orange", "hex": "#FF7900"},
            {"name": "Saffron", "hex": "#F4C430"},
            {"name": "Autumn Leaf", "hex": "#E86100"},
            {"name": "Crimson Carrot", "hex": "#F94D00"},
            {"name": "Tiger Orange", "hex": "#F28500"},
            {"name": "Bronze Spice", "hex": "#CD5700"},
            {"name": "Copperwood", "hex": "#B56917"},
            {"name": "Princeton Orange", "hex": "#FF8200"},
            {"name": "Sunflower Gold", "hex": "#F1B42F"},
            {"name": "Almond Cream", "hex": "#EFDECD"},
            {"name": "Dusty Taupe", "hex": "#9F8170"},
            {"name": "Beige", "hex": "#F5F5DC"},
            {"name": "Dark Coffee", "hex": "#3D2B1F"},
            {"name": "Rich Mahogany", "hex": "#3D0C02"},
            {"name": "Charcoal Brown", "hex": "#3B3C36"},
            {"name": "Clay Soil", "hex": "#79443B"},
            {"name": "Bone", "hex": "#E3DAC9"},
            {"name": "Bronze", "hex": "#CD7F32"},
            {"name": "Rust Brown", "hex": "#993300"},
            {"name": "Cinnamon Wood", "hex": "#AF6E4D"},
            {"name": "Light Bronze", "hex": "#DAA06D"},
            {"name": "Burnt Peach", "hex": "#E97451"},
            {"name": "Chestnut", "hex": "#8A3324"},
            {"name": "Camel", "hex": "#C19A6B"},
            {"name": "Espresso", "hex": "#592720"},
            {"name": "Golden Chestnut", "hex": "#CC7F3B"},
            {"name": "Faded Copper", "hex": "#A0785A"},
            {"name": "Reddish Brown", "hex": "#954535"},
            {"name": "Raw Umber", "hex": "#7B3F00"},
            {"name": "Golden Sand", "hex": "#DDD06A"},
            {"name": "Chocolate", "hex": "#D2691E"},
            {"name": "Coffee Bean", "hex": "#6F4E37"},
            {"name": "Copper", "hex": "#B87333"},
            {"name": "Olive Wood", "hex": "#81613E"},
            {"name": "Dark Khaki", "hex": "#4A412A"},
            {"name": "Pale Oak", "hex": "#DAC8AE"},
            {"name": "Sunlit Clay", "hex": "#E1A95F"},
            {"name": "Sand", "hex": "#C2B280"},
            {"name": "Light Caramel", "hex": "#E5AA70"},
            {"name": "Olive Bark", "hex": "#6C541E"},
            {"name": "Amber Earth", "hex": "#E48400"},
            {"name": "Golden Earth", "hex": "#996515"},
            {"name": "Harvest Gold", "hex": "#DA9100"},
            {"name": "Khaki Beige", "hex": "#C3B091"},
            {"name": "Brown Bark", "hex": "#6B4423"},
            {"name": "Mauve Bark", "hex": "#674C47"},
            {"name": "Ochre", "hex": "#CC7722"},
            {"name": "Toffee Brown", "hex": "#926644"},
            {"name": "Terracotta Clay", "hex": "#A45A52"},
            {"name": "Oxidized Iron", "hex": "#A81C07"},
            {"name": "Saddle Brown", "hex": "#80461B"},
            {"name": "Sandy Brown", "hex": "#F4A460"},
            {"name": "Golden Bronze", "hex": "#CBA135"},
            {"name": "Dark Walnut", "hex": "#59260B"},
            {"name": "Walnut", "hex": "#704214"},
            {"name": "Brandy", "hex": "#882D17"},
            {"name": "Red Ochre", "hex": "#CB410B"},
            {"name": "Tan", "hex": "#D2B48C"},
            {"name": "Taupe", "hex": "#483C32"},
            {"name": "Ash Brown", "hex": "#635147"},
            {"name": "Deep Mocha", "hex": "#44362F"},
            {"name": "Stone Brown", "hex": "#5C5248"},
            {"name": "Taupe Grey", "hex": "#645452"},
            {"name": "Wheat", "hex": "#F5DEB3"},
            {"name": "Straw Gold", "hex": "#E9D66B"},
            {"name": "Bright Lemon", "hex": "#FDEE00"},
            {"name": "Sandy Clay", "hex": "#E0AB76"},
            {"name": "Sunbeam Yellow", "hex": "#FFEF00"},
            {"name": "Lime Yellow", "hex": "#DFFF00"},
            {"name": "Golden Glow", "hex": "#E4D00A"},
            {"name": "Ivory Mist", "hex": "#FFF8E7"},
            {"name": "Cream", "hex": "#FFFDD0"},
            {"name": "Dark Goldenrod", "hex": "#B8860B"},
            {"name": "Soft Fawn", "hex": "#CDB280"},
            {"name": "Light Gold", "hex": "#EEDC82"},
            {"name": "Golden Orange", "hex": "#EF9B0F"},
            {"name": "Metallic Gold", "hex": "#D4AF37"},
            {"name": "Amber Honey", "hex": "#E6A817"},
            {"name": "Canary Yellow", "hex": "#FCF75E"},
            {"name": "Ivory", "hex": "#FFFFF0"},
            {"name": "Jasmine", "hex": "#F8DE7E"},
            {"name": "Bright Amber", "hex": "#FACA16"},
            {"name": "Lemon Chiffon", "hex": "#FFFACD"},
            {"name": "Neon Chartreuse", "hex": "#E3FF00"},
            {"name": "Light Yellow", "hex": "#FFFFE0"},
            {"name": "Banana Cream", "hex": "#FBEC5D"},
            {"name": "School Bus Yellow", "hex": "#FFC40C"},
            {"name": "Lime Cream", "hex": "#E3F988"},
            {"name": "Mustard", "hex": "#FFDB58"},
            {"name": "Royal Gold", "hex": "#FADA5E"},
            {"name": "Navajo White", "hex": "#FFDEAD"},
            {"name": "Old Gold", "hex": "#CFB53B"},
            {"name": "Olive", "hex": "#808000"},
            {"name": "Soft Peach", "hex": "#FADFAD"},
            {"name": "Lemon Lime", "hex": "#D1E231"},
            {"name": "Tuscan Sun", "hex": "#F4C431"},
            {"name": "Bright Gold", "hex": "#FFD800"},
            {"name": "Amber Flame", "hex": "#FFBA00"},
            {"name": "Pale Amber", "hex": "#E4D96F"},
            {"name": "Golden Pollen", "hex": "#FFCC33"},
            {"name": "Apricot Cream", "hex": "#FAD6A5"},
            {"name": "Vanilla Custard", "hex": "#F3E5AB"},
            {"name": "Yellow", "hex": "#FFFF00"},
            {"name": "Lime Moss", "hex": "#8DB600"},
            {"name": "Tropical Mint", "hex": "#00FFBF"},
            {"name": "Sage Green", "hex": "#7BA05B"},
            {"name": "Forest Moss", "hex": "#568203"},
            {"name": "Neon Grass", "hex": "#66FF00"},
            {"name": "Deep Forest", "hex": "#004225"},
            {"name": "Pine Teal", "hex": "#1B4D3E"},
            {"name": "Dark Spruce", "hex": "#1E4D2B"},
            {"name": "Emerald Depths", "hex": "#00563B"},
            {"name": "Celadon", "hex": "#ACE1AF"},
            {"name": "Lime Flash", "hex": "#80FF00"},
            {"name": "Cyan", "hex": "#00FFFF"},
            {"name": "Evergreen", "hex": "#013220"},
            {"name": "Olive Leaf", "hex": "#4A5D23"},
            {"name": "Jade Green", "hex": "#03C03C"},
            {"name": "Turf Green", "hex": "#177245"},
            {"name": "Dark Emerald", "hex": "#00693E"},
            {"name": "Emerald", "hex": "#50C878"},
            {"name": "Electric Green", "hex": "#00FF40"},
            {"name": "Fern", "hex": "#4F7942"},
            {"name": "Forest Green", "hex": "#228B22"},
            {"name": "Lime", "hex": "#00FF00"},
            {"name": "Green Yellow", "hex": "#ADFF2F"},
            {"name": "Spring Laser", "hex": "#3FFF00"},
            {"name": "Honeydew", "hex": "#F0FFF0"},
            {"name": "Deep Teal", "hex": "#49796B"},
            {"name": "Hunter Green", "hex": "#355E3B"},
            {"name": "India Green", "hex": "#138808"},
            {"name": "Jungle Green", "hex": "#00A86B"},
            {"name": "Seaweed", "hex": "#29AB87"},
            {"name": "Bright Fern", "hex": "#4CBB17"},
            {"name": "Lawn Green", "hex": "#7CFC00"},
            {"name": "Light Green", "hex": "#90EE90"},
            {"name": "Chartreuse", "hex": "#C0FF00"},
            {"name": "Lime Green", "hex": "#32CD32"},
            {"name": "Malachite", "hex": "#0BDA51"},
            {"name": "Moss Green", "hex": "#74C365"},
            {"name": "Dark Teal", "hex": "#004953"},
            {"name": "Mint Leaf", "hex": "#3EB489"},
            {"name": "Palm Leaf", "hex": "#8A9A5B"},
            {"name": "Pine Blue", "hex": "#317873"},
            {"name": "Laser Green", "hex": "#39FF14"},
            {"name": "Green", "hex": "#008000"},
            {"name": "Muted Olive", "hex": "#9AB973"},
            {"name": "Black Forest", "hex": "#00401A"},
            {"name": "Verdigris", "hex": "#00A693"},
            {"name": "Medium Jungle", "hex": "#00A550"},
            {"name": "Blue Spruce", "hex": "#01796F"},
            {"name": "Willow Green", "hex": "#93C572"},
            {"name": "Dusty Olive", "hex": "#6C7C59"},
            {"name": "Strong Cyan", "hex": "#00CCCC"},
            {"name": "Dry Sage", "hex": "#BCB88A"},
            {"name": "Mint Glow", "hex": "#76FF7A"},
            {"name": "Sea Green", "hex": "#2E8B57"},
            {"name": "Radioactive Grass", "hex": "#55DD33"},
            {"name": "Shamrock", "hex": "#009E60"},
            {"name": "Slime Lime", "hex": "#A7FC00"},
            {"name": "Spring Green", "hex": "#00FF7F"},
            {"name": "Tea Green", "hex": "#D0F0C0"},
            {"name": "Teal", "hex": "#008080"},
            {"name": "Turquoise", "hex": "#40E0D0"},
            {"name": "Jungle Teal", "hex": "#40826D"},
            {"name": "Yellow Green", "hex": "#9ACD32"},
            {"name": "Alice Blue", "hex": "#F0F8FF"},
            {"name": "Cyan Glow", "hex": "#0FFFFF"},
            {"name": "Aquamarine", "hex": "#7FFFD4"},
            {"name": "Azure Blue", "hex": "#007FFF"},
            {"name": "Azure Mist", "hex": "#F0FFFF"},
            {"name": "Blue Green", "hex": "#0D98BA"},
            {"name": "Deep Sky Blue", "hex": "#00BFFF"},
            {"name": "Stormy Teal", "hex": "#006D6F"},
            {"name": "Icy Aqua", "hex": "#B2FFFF"},
            {"name": "Cerulean", "hex": "#007BA7"},
            {"name": "Dark Cyan", "hex": "#008B8B"},
            {"name": "Electric Aqua", "hex": "#7DF9FF"},
            {"name": "Neon Ice", "hex": "#15F4EE"},
            {"name": "Ocean Mist", "hex": "#3AB09E"},
            {"name": "Soft Cyan", "hex": "#99FFFF"},
            {"name": "Light Cyan", "hex": "#E0FFFF"},
            {"name": "Light Sea Green", "hex": "#20B2AA"},
            {"name": "Frozen Water", "hex": "#DFFFFD"},
            {"name": "Pacific Blue", "hex": "#3AA8C1"},
            {"name": "Turquoise Surf", "hex": "#1CA9C9"},
            {"name": "Bright Sky", "hex": "#00B7EB"},
            {"name": "Deep Ocean", "hex": "#007A74"},
            {"name": "Pearl Aqua", "hex": "#81D8D0"},
            {"name": "Tropical Teal", "hex": "#43B3AE"},
            {"name": "Sky Aqua", "hex": "#00CCFF"},
            {"name": "Seagrass", "hex": "#39A78D"},
            {"name": "Sky Surge", "hex": "#00B9E8"},
            {"name": "Air Force Blue", "hex": "#5D8AA8"},
            {"name": "Steel Blue", "hex": "#72A0C1"},
            {"name": "Cool Sky", "hex": "#6CB4EE"},
            {"name": "Bright Marine", "hex": "#0070BB"},
            {"name": "Baby Blue", "hex": "#89CFF0"},
            {"name": "Oxford Navy", "hex": "#003262"},
            {"name": "Cornflower Ocean", "hex": "#2072AF"},
            {"name": "Brilliant Azure", "hex": "#318CE7"},
            {"name": "Blue", "hex": "#0000FF"},
            {"name": "Blue Grey", "hex": "#6699CC"},
            {"name": "Bondi Blue", "hex": "#0095B6"},
            {"name": "Digital Blue", "hex": "#0070FF"},
            {"name": "Royal Azure", "hex": "#3457D5"},
            {"name": "Muted Teal", "hex": "#85B09A"},
            {"name": "Sky Reflection", "hex": "#7BAFD4"},
            {"name": "Blue Bell", "hex": "#4997D0"},
            {"name": "Sapphire Sky", "hex": "#246BCE"},
            {"name": "Blue Energy", "hex": "#468FEA"},
            {"name": "Ultrasonic Blue", "hex": "#3B00DB"},
            {"name": "Cobalt Blue", "hex": "#0047AB"},
            {"name": "Pale Sky", "hex": "#B9D9EB"},
            {"name": "Cornflower Blue", "hex": "#6495ED"},
            {"name": "Crayola Blue", "hex": "#1F75FE"},
            {"name": "True Azure", "hex": "#0000B8"},
            {"name": "Twilight Indigo", "hex": "#1F305E"},
            {"name": "Tech Blue", "hex": "#1560BD"},
            {"name": "Dodger Blue", "hex": "#1E90FF"},
            {"name": "Navy Electric", "hex": "#00009C"},
            {"name": "Egyptian Blue", "hex": "#1034A6"},
            {"name": "Deep Twilight", "hex": "#16166B"},
            {"name": "Glaucous", "hex": "#6082B6"},
            {"name": "Ocean Deep", "hex": "#1164B4"},
            {"name": "Electric Indigo", "hex": "#6F00FF"},
            {"name": "Twitter Blue", "hex": "#0072BB"},
            {"name": "Indigo", "hex": "#4B0082"},
            {"name": "Yale Blue", "hex": "#00416A"},
            {"name": "International Klein Blue", "hex": "#002FA7"},
            {"name": "Baby Blue Ice", "hex": "#8AB9F1"},
            {"name": "Baltic Blue", "hex": "#26619C"},
            {"name": "Light Blue", "hex": "#ADD8E6"},
            {"name": "Sky Blue", "hex": "#87CEFA"},
            {"name": "Majorelle Blue", "hex": "#6050DC"},
            {"name": "French Blue", "hex": "#2B4593"},
            {"name": "Maya Blue", "hex": "#73C2FB"},
            {"name": "Medium Blue", "hex": "#0000CD"},
            {"name": "Medium Slate Blue", "hex": "#7B68EE"},
            {"name": "Midnight Blue", "hex": "#191970"},
            {"name": "Pacific Cyan", "hex": "#0093AF"},
            {"name": "Navy", "hex": "#000080"},
            {"name": "Ocean Blue", "hex": "#0087BD"},
            {"name": "Electric Sapphire", "hex": "#4666FF"},
            {"name": "Frosted Blue", "hex": "#A4DDED"},
            {"name": "Prussian Blue", "hex": "#002147"},
            {"name": "Bright Indigo", "hex": "#273BE2"},
            {"name": "Frozen Lake", "hex": "#87D3F8"},
            {"name": "Deep Navy", "hex": "#011F5B"},
            {"name": "Periwinkle", "hex": "#CCCCFF"},
            {"name": "Persian Blue", "hex": "#1C39BB"},
            {"name": "Electric Royal", "hex": "#000F89"},
            {"name": "Fresh Sky", "hex": "#45B1E8"},
            {"name": "Steel Azure", "hex": "#224C98"},
            {"name": "Powder Blue", "hex": "#9EB9D4"},
            {"name": "Deep Space Blue", "hex": "#003153"},
            {"name": "True Cobalt", "hex": "#002387"},
            {"name": "Full Spectrum Blue", "hex": "#2454FF"},
            {"name": "Royal Blue", "hex": "#4169E1"},
            {"name": "Imperial Blue", "hex": "#002366"},
            {"name": "Cool Horizon", "hex": "#76ABDF"},
            {"name": "Sapphire", "hex": "#0F52BA"},
            {"name": "Bright Teal Blue", "hex": "#0076B6"},
            {"name": "Slate Indigo", "hex": "#4B61D1"},
            {"name": "Dusty Denim", "hex": "#5D89BA"},
            {"name": "Sky Blue (Light)", "hex": "#87CEEB"},
            {"name": "Space Indigo", "hex": "#1E2952"},
            {"name": "Laser Blue", "hex": "#0059CF"},
            {"name": "Smart Blue", "hex": "#2D68C4"},
            {"name": "Bright Ocean", "hex": "#3E8EDE"},
            {"name": "Rich Cerulean", "hex": "#2774AE"},
            {"name": "Dark Ultramarine", "hex": "#120A8F"},
            {"name": "Cloudy Sky", "hex": "#4B92DB"},
            {"name": "Icy Blue", "hex": "#AFDBF5"},
            {"name": "Ocean Twilight", "hex": "#324AB2"},
            {"name": "Wisteria Blue", "hex": "#7C9ED9"},
            {"name": "Regal Navy", "hex": "#00356B"},
            {"name": "Dusk Blue", "hex": "#2E5090"},
            {"name": "Vivid Royal", "hex": "#0014A8"},
            {"name": "Amethyst Smoke", "hex": "#B284BE"},
            {"name": "Lavender Purple", "hex": "#9966CC"},
            {"name": "Blue Violet", "hex": "#8A2BE2"},
            {"name": "Royal Plum", "hex": "#702963"},
            {"name": "Dusty Lavender", "hex": "#856088"},
            {"name": "Midnight Violet", "hex": "#301934"},
            {"name": "Dark Violet", "hex": "#9400D3"},
            {"name": "Mauve Shadow", "hex": "#614051"},
            {"name": "Hyper Magenta", "hex": "#BF00FF"},
            {"name": "Violet Ray", "hex": "#8F00FF"},
            {"name": "Vintage Grape", "hex": "#563C5C"},
            {"name": "Velvet Orchid", "hex": "#6C3082"},
            {"name": "Pastel Petal", "hex": "#F2C1D1"},
            {"name": "Raspberry Plum", "hex": "#B53389"},
            {"name": "Orchid Mist", "hex": "#D473D4"},
            {"name": "Royal Violet", "hex": "#8806CE"},
            {"name": "Magenta", "hex": "#FF00FF"},
            {"name": "Indigo Bloom", "hex": "#6F2DA8"},
            {"name": "Mauve Magic", "hex": "#DF73FF"},
            {"name": "Violet Twilight", "hex": "#5A4FCF"},
            {"name": "Blackberry Cream", "hex": "#5B3256"},
            {"name": "Lavender Blush", "hex": "#FFF0F5"},
            {"name": "Bright Lavender", "hex": "#B57EDC"},
            {"name": "Lavender", "hex": "#E6E6FA"},
            {"name": "Lilac", "hex": "#C8A2C8"},
            {"name": "Dark Magenta", "hex": "#880085"},
            {"name": "Mauve", "hex": "#E0B0FF"},
            {"name": "Royal Orchid", "hex": "#8D029B"},
            {"name": "Fuchsia Plum", "hex": "#C54B8C"},
            {"name": "Dark Raspberry", "hex": "#8B004B"},
            {"name": "Orchid", "hex": "#DA70D6"},
            {"name": "Deep Purple", "hex": "#682860"},
            {"name": "Lavender Veil", "hex": "#FAE6FA"},
            {"name": "Indigo Ink", "hex": "#32127A"},
            {"name": "Neon Violet", "hex": "#DF00FF"},
            {"name": "Pink Orchid", "hex": "#DBB2D1"},
            {"name": "Plum", "hex": "#DDA0DD"},
            {"name": "Vintage Lavender", "hex": "#86608E"},
            {"name": "Old Rose", "hex": "#CC8899"},
            {"name": "Purple", "hex": "#800080"},
            {"name": "Amethyst", "hex": "#9A4EAE"},
            {"name": "Rebecca Purple", "hex": "#663399"},
            {"name": "Deep Lilac", "hex": "#7851A9"},
            {"name": "Medium Violet Red", "hex": "#C71585"},
            {"name": "Dark Amethyst", "hex": "#32174D"},
            {"name": "Slate Blue", "hex": "#6A5ACD"},
            {"name": "Vivid Orchid", "hex": "#CC33CC"},
            {"name": "Indigo Velvet", "hex": "#512888"},
            {"name": "Thistle", "hex": "#D8BFD8"},
            {"name": "Soft Periwinkle", "hex": "#9683EC"},
            {"name": "Crimson Violet", "hex": "#66023C"},
            {"name": "Dusty Grape", "hex": "#645394"},
            {"name": "Purple (X11)", "hex": "#A020F0"},
            {"name": "Ultra Violet", "hex": "#8000FF"},
            {"name": "Wisteria", "hex": "#C9A0DC"},
            {"name": "Amaranth", "hex": "#E52B50"},
            {"name": "Velvet Purple", "hex": "#683068"},
            {"name": "Neon Fuchsia", "hex": "#FF1DCE"},
            {"name": "Hot Rose", "hex": "#CA1F7B"},
            {"name": "Barbie Pink", "hex": "#FF0090"},
            {"name": "Rose Punch", "hex": "#D0417E"},
            {"name": "Berry Blush", "hex": "#9F4576"},
            {"name": "Grape Soda", "hex": "#8E4585"},
            {"name": "Cotton Bloom", "hex": "#FE4EDA"},
            {"name": "Vintage Berry", "hex": "#8E3A59"},
            {"name": "Raspberry Red", "hex": "#E30B5C"},
            {"name": "Fuchsia Pop", "hex": "#FF33CC"},
            {"name": "Bubblegum Fizz", "hex": "#FF66CC"},
            {"name": "Lilac Ash", "hex": "#AA98A9"},
            {"name": "Shocking Pink", "hex": "#FC0FC0"},
            {"name": "Bright Peony", "hex": "#FF6FFF"},
            {"name": "Petal Pink", "hex": "#CF71AF"},
            {"name": "Hot Berry", "hex": "#CF3476"},
            {"name": "Violet", "hex": "#EE82EE"},
            {"name": "Pink Mist", "hex": "#F19CBB"},
            {"name": "Blush Rose", "hex": "#DE5D83"},
            {"name": "Baby Pink", "hex": "#FFA6C9"},
            {"name": "Powder Petal", "hex": "#F1DDCF"},
            {"name": "Cherry Blossom", "hex": "#FFB7C5"},
            {"name": "Rose Kiss", "hex": "#F56FA1"},
            {"name": "Berry Lipstick", "hex": "#D71868"},
            {"name": "Wild Strawberry", "hex": "#F64A8A"},
            {"name": "Rose Wine", "hex": "#C74375"},
            {"name": "Electric Rose", "hex": "#F400A1"},
            {"name": "Neon Rose", "hex": "#FF00CC"},
            {"name": "Hot Pink (Web)", "hex": "#FF69B4"},
            {"name": "Blush Pop", "hex": "#FBAED2"},
            {"name": "Fuchsia Flame", "hex": "#E4007C"},
            {"name": "Petal Frost", "hex": "#FFDAE9"},
            {"name": "Soft Blossom", "hex": "#F2BDCD"},
            {"name": "Almond Silk", "hex": "#EDCDC2"},
            {"name": "Peach Glow", "hex": "#FFCBA4"},
            {"name": "Brilliant Rose", "hex": "#FE28A2"},
            {"name": "Pink Carnation", "hex": "#F77FBE"},
            {"name": "Petal Rouge", "hex": "#ED7A9B"},
            {"name": "Razzmatazz", "hex": "#E3256B"},
            {"name": "Berry Crush", "hex": "#B3446C"},
            {"name": "Dragonfruit", "hex": "#F9429E"},
            {"name": "Seashell", "hex": "#FFF5EE"},
            {"name": "Bubblegum Tint", "hex": "#FC89AC"},
            {"name": "Sweet Peony", "hex": "#DE6FA1"},
            {"name": "Soft Linen", "hex": "#EDEAE0"},
            {"name": "Platinum", "hex": "#F2F3F4"},
            {"name": "Antique White", "hex": "#FAEBD7"},
            {"name": "Porcelain", "hex": "#FEFEFA"},
            {"name": "Cornsilk", "hex": "#FFF8DC"},
            {"name": "Pearl Beige", "hex": "#EFDFBB"},
            {"name": "Eggshell", "hex": "#F0EAD6"},
            {"name": "Floral White", "hex": "#FFFAF0"},
            {"name": "Ghost White", "hex": "#F8F8FF"},
            {"name": "Parchment", "hex": "#F4F0EC"},
            {"name": "Linen", "hex": "#FAF0E6"},
            {"name": "Lavender Mist", "hex": "#F8F4FF"},
            {"name": "Mint Cream", "hex": "#F5FFFA"},
            {"name": "Frosted Mint", "hex": "#E9FFDB"},
            {"name": "Old Lace", "hex": "#FDF5E6"},
            {"name": "Vanilla Cream", "hex": "#F1E9D2"},
            {"name": "Sand Dune", "hex": "#EAE0C8"},
            {"name": "Alabaster Grey", "hex": "#E5E4E2"},
            {"name": "Bright Snow", "hex": "#F7F7F7"},
            {"name": "Snow", "hex": "#FFFAFA"},
            {"name": "White", "hex": "#FFFFFF"},
            {"name": "White Smoke", "hex": "#F5F5F5"},
            {"name": "Dust Grey", "hex": "#DBD7D2"},
            {"name": "Silver", "hex": "#C0C0C0"},
            {"name": "Pale Slate", "hex": "#BEBFC5"},
            {"name": "Ash Grey", "hex": "#B2BEB5"},
            {"name": "Cool Steel", "hex": "#91A3B0"},
            {"name": "Lavender Grey", "hex": "#8C92AC"},
            {"name": "Rosy Granite", "hex": "#8B8589"},
            {"name": "Grey Olive", "hex": "#848482"},
            {"name": "Grey", "hex": "#808080"},
            {"name": "Slate Grey", "hex": "#708090"},
            {"name": "Dim Grey", "hex": "#696969"},
            {"name": "Charcoal", "hex": "#555555"},
            {"name": "Blue Slate", "hex": "#536878"},
            {"name": "Jet Black", "hex": "#2A3439"},
            {"name": "Granite", "hex": "#4D5D53"},
            {"name": "Dark Slate Grey", "hex": "#2F4F4F"},
            {"name": "Black", "hex": "#000000"},
            {"name": "Deep Walnut", "hex": "#4B3621"},
            {"name": "Charcoal Blue", "hex": "#36454F"},
            {"name": "Ebony", "hex": "#555D50"},
            {"name": "Carbon Black", "hex": "#1B1B1B"},
            {"name": "Graphite", "hex": "#343434"},
            {"name": "Onyx", "hex": "#111111"},
            {"name": "Gunmetal", "hex": "#353839"},
            {"name": "Iron Grey", "hex": "#414A4C"},
            {"name": "Shadow Grey", "hex": "#242124"},
            {"name": "Ink Black", "hex": "#010B13"},
            {"name": "Pitch Black", "hex": "#100C08"}
        ];

// ============================================================
// DOM ELEMENTS
// ============================================================

const colorList = document.getElementById("colorList");
const detailsPanel = document.getElementById("detailsPanel");

const searchInput = document.getElementById("searchInput");

const colorCount = document.getElementById("colorCount");
const filteredCount = document.getElementById("filteredCount");


// ============================================================
// STATE
// ============================================================

let filteredColors = [...colorData];

let selectedColor = null;


// ============================================================
// COLOR CONVERSION FUNCTIONS
// ============================================================

function hexToRgb(hex) {

    hex = hex.replace("#", "");

    if (hex.length === 3) {

        hex = hex
            .split("")
            .map(char => char + char)
            .join("");
    }

    const bigint = parseInt(hex, 16);

    return {

        r: (bigint >> 16) & 255,

        g: (bigint >> 8) & 255,

        b: bigint & 255
    };
}


function rgbToHex(r, g, b) {

    r = Math.round(Math.max(0, Math.min(255, r)));
    g = Math.round(Math.max(0, Math.min(255, g)));
    b = Math.round(Math.max(0, Math.min(255, b)));

    return (

        "#" +

        [r, g, b]

            .map(value =>
                value
                    .toString(16)
                    .padStart(2, "0")
            )

            .join("")

            .toUpperCase()
    );
}


function rgbToHsl(r, g, b) {

    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);

    let h = 0;
    let s = 0;

    const l = (max + min) / 2;


    if (max !== min) {

        const difference = max - min;


        s =

            l > 0.5

                ? difference / (2 - max - min)

                : difference / (max + min);


        switch (max) {

            case r:

                h =
                    (g - b) / difference +
                    (g < b ? 6 : 0);

                break;


            case g:

                h =
                    (b - r) / difference +
                    2;

                break;


            case b:

                h =
                    (r - g) / difference +
                    4;

                break;
        }


        h /= 6;
    }


    return {

        h: Math.round(h * 360),

        s: Math.round(s * 100),

        l: Math.round(l * 100)
    };
}


function hslToRgb(h, s, l) {

    h /= 360;
    s /= 100;
    l /= 100;

    let r;
    let g;
    let b;


    if (s === 0) {

        r = g = b = l;

    } else {

        const hueToRgb = (p, q, t) => {

            if (t < 0) t += 1;

            if (t > 1) t -= 1;


            if (t < 1 / 6) {

                return p + (q - p) * 6 * t;
            }


            if (t < 1 / 2) {

                return q;
            }


            if (t < 2 / 3) {

                return p +
                    (q - p) *
                    (2 / 3 - t) *
                    6;
            }


            return p;
        };


        const q =

            l < 0.5

                ? l * (1 + s)

                : l + s - l * s;


        const p = 2 * l - q;


        r = hueToRgb(p, q, h + 1 / 3);

        g = hueToRgb(p, q, h);

        b = hueToRgb(p, q, h - 1 / 3);
    }


    return {

        r: Math.round(r * 255),

        g: Math.round(g * 255),

        b: Math.round(b * 255)
    };
}


function hslToHex(h, s, l) {

    const rgb = hslToRgb(h, s, l);


    return rgbToHex(

        rgb.r,

        rgb.g,

        rgb.b
    );
}


// ============================================================
// COLOR FAMILY
// ============================================================

function getColorFamily(hex) {

    const rgb = hexToRgb(hex);

    const hsl = rgbToHsl(

        rgb.r,

        rgb.g,

        rgb.b
    );


    if (hsl.s < 10) {

        if (hsl.l < 20) return "Black";

        if (hsl.l > 85) return "White";

        return "Gray";
    }


    if (hsl.h < 15 || hsl.h >= 345) {

        return "Red";
    }


    if (hsl.h < 45) {

        return "Orange";
    }


    if (hsl.h < 70) {

        return "Yellow";
    }


    if (hsl.h < 170) {

        return "Green";
    }


    if (hsl.h < 200) {

        return "Cyan";
    }


    if (hsl.h < 260) {

        return "Blue";
    }


    if (hsl.h < 290) {

        return "Purple";
    }


    return "Pink";
}


// ============================================================
// COLOR INTELLIGENCE
// ============================================================

function getIntel(color) {

    const rgb = hexToRgb(color.hex);

    const hsl = rgbToHsl(

        rgb.r,

        rgb.g,

        rgb.b
    );


    let temp = "Neutral";


    if (hsl.s < 10) {

        temp = "Neutral";

    } else if (

        hsl.h <= 90 ||
        hsl.h >= 330

    ) {

        temp = "Warm";

    } else if (

        hsl.h >= 100 &&
        hsl.h <= 270

    ) {

        temp = "Cool";

    } else {

        temp = "Transition";
    }


    let psych = "";
    let history = "";
    let apps = "";
    let meaning = "";
    let whyUse = "";


    if (hsl.s < 10) {

        psych =
            "Offers cognitive relief, structural balance, timeless stability, and minimal distraction.";

        history =
            "Neutrals have long formed the foundation of architecture, printing, photography, and minimalist design.";

        apps =
            "Useful for typography, backgrounds, layouts, and balancing more vibrant accent colors.";

        meaning =
            "Clarity, balance, stability, purity, and focus.";

        whyUse =
            `Use ${color.name} as a foundation that helps surrounding colors stand out.`;

    } else if (

        hsl.h < 30 ||
        hsl.h >= 330

    ) {

        psych =
            "Creates strong emotional intensity, warmth, energy, and immediate visual attention.";

        history =
            "Historically associated with powerful pigments, passion, ceremony, royalty, and artistic expression.";

        apps =
            "Useful for calls to action, energetic branding, dramatic focal points, and high-impact design.";

        meaning =
            "Vitality, passion, power, courage, and bold expression.";

        whyUse =
            `Use ${color.name} when you want immediate attention and strong emotional impact.`;

    } else if (hsl.h < 70) {

        psych =
            "Evokes warmth, optimism, creativity, vitality, and organic comfort.";

        history =
            "Connected to natural earth pigments, ochres, sunlight, harvest traditions, and ancient art.";

        apps =
            "Popular in hospitality, food branding, warm interfaces, and approachable visual identities.";

        meaning =
            "Creativity, warmth, intelligence, optimism, and abundance.";

        whyUse =
            `Use ${color.name} to create an inviting and energetic atmosphere.`;

    } else if (hsl.h < 170) {

        psych =
            "Encourages balance, renewal, calmness, and a connection with nature.";

        history =
            "Historically connected to botanical life, landscapes, growth, and seasonal renewal.";

        apps =
            "Common in eco-branding, wellness, finance, sustainability, and biophilic design.";

        meaning =
            "Growth, health, prosperity, stability, and harmony.";

        whyUse =
            `Use ${color.name} to communicate trust, growth, calm, or nature.`;

    } else if (hsl.h < 260) {

        psych =
            "Promotes clarity, calmness, trust, security, and intellectual focus.";

        history =
            "Blue and cyan pigments have historically been associated with rare minerals, royalty, and sacred imagery.";

        apps =
            "Widely used in technology, enterprise software, healthcare, corporate design, and tranquil environments.";

        meaning =
            "Trust, intelligence, serenity, stability, and authority.";

        whyUse =
            `Use ${color.name} when you want a dependable, calm, and professional feeling.`;

    } else {

        psych =
            "Stimulates imagination, creativity, luxury, mystery, and artistic introspection.";

        history =
            "Purple pigments were historically rare and often associated with royalty, spirituality, and prestige.";

        apps =
            "Popular in creative brands, luxury products, cosmetics, entertainment, and premium digital design.";

        meaning =
            "Wisdom, luxury, mystery, spirituality, and originality.";

        whyUse =
            `Use ${color.name} when you want a distinctive and imaginative premium aesthetic.`;
    }


    return {

        rgb,

        hsl,

        temp,

        psych,

        history,

        apps,

        meaning,

        whyUse
    };
}


// ============================================================
// COLOR VARIATIONS
// ============================================================

function getColorVariations(hex) {

    const rgb = hexToRgb(hex);

    const hsl = rgbToHsl(

        rgb.r,

        rgb.g,

        rgb.b
    );


    return {

        lighter:

            hslToHex(

                hsl.h,

                hsl.s,

                Math.min(100, hsl.l + 20)
            ),


        darker:

            hslToHex(

                hsl.h,

                hsl.s,

                Math.max(0, hsl.l - 20)
            ),


        muted:

            hslToHex(

                hsl.h,

                Math.max(0, hsl.s - 30),

                hsl.l
            ),


        saturated:

            hslToHex(

                hsl.h,

                Math.min(100, hsl.s + 25),

                hsl.l
            )
    };
}


// ============================================================
// HARMONIES
// ============================================================

function getHarmonies(hex) {

    const rgb = hexToRgb(hex);

    const hsl = rgbToHsl(

        rgb.r,

        rgb.g,

        rgb.b
    );


    return {

        complementary:

            hslToHex(

                (hsl.h + 180) % 360,

                hsl.s,

                hsl.l
            ),


        analogous: [

            hslToHex(

                (hsl.h + 330) % 360,

                hsl.s,

                hsl.l
            ),

            hslToHex(

                (hsl.h + 30) % 360,

                hsl.s,

                hsl.l
            )
        ],


        triadic: [

            hslToHex(

                (hsl.h + 120) % 360,

                hsl.s,

                hsl.l
            ),

            hslToHex(

                (hsl.h + 240) % 360,

                hsl.s,

                hsl.l
            )
        ]
    };
}


// ============================================================
// CONTRAST
// ============================================================

function getRelativeLuminance(hex) {

    const rgb = hexToRgb(hex);


    const channels = [

        rgb.r / 255,

        rgb.g / 255,

        rgb.b / 255

    ].map(value =>

        value <= 0.03928

            ? value / 12.92

            : Math.pow(

                (value + 0.055) / 1.055,

                2.4
            )
    );


    return (

        0.2126 * channels[0] +

        0.7152 * channels[1] +

        0.0722 * channels[2]
    );
}


function getContrastRatio(hex1, hex2) {

    const lum1 = getRelativeLuminance(hex1);

    const lum2 = getRelativeLuminance(hex2);


    const lighter = Math.max(lum1, lum2);

    const darker = Math.min(lum1, lum2);


    return (

        lighter + 0.05

    ) / (

        darker + 0.05
    );
}


function getBestTextColor(hex) {

    return

        getContrastRatio(hex, "#FFFFFF") >

        getContrastRatio(hex, "#000000")

            ? "#FFFFFF"

            : "#000000";
}


// ============================================================
// COPY FUNCTION
// ============================================================

function copyToClipboard(text) {

    navigator.clipboard

        .writeText(text)

        .then(() => {

            showToast(`${text} copied!`);
        });
}


function showToast(message) {

    let toast =
        document.getElementById("catalogToast");


    if (!toast) {

        toast =
            document.createElement("div");

        toast.id =
            "catalogToast";

        toast.className =
            "catalog-toast";

        document.body.appendChild(toast);
    }


    toast.textContent =
        message;


    toast.classList.add("show");


    setTimeout(() => {

        toast.classList.remove("show");

    }, 2200);
}


// ============================================================
// RENDER COLOR LIST
// ============================================================

function renderColorList() {

    if (!colorList) return;


    colorList.innerHTML = "";


    if (filteredColors.length === 0) {

        colorList.innerHTML = `

            <div class="no-results">
                No colors found.
            </div>
        `;

        return;
    }


    filteredColors.forEach(color => {

        const item =
            document.createElement("button");


        item.type =
            "button";


        item.className =
            "color-item";


        if (

            selectedColor &&
            selectedColor.hex === color.hex

        ) {

            item.classList.add("active");
        }


        item.innerHTML = `

            <span
                class="color-swatch"
                style="background: ${color.hex};"
            ></span>

            <span class="color-name">
                ${color.name}
            </span>

            <span class="color-hex">
                ${color.hex}
            </span>
        `;


        item.addEventListener(
            "click",
            () => {

                selectedColor =
                    color;


                renderColorList();

                renderDetails(color);
            }
        );


        colorList.appendChild(item);
    });
}


// ============================================================
// RENDER DETAILS PANEL
// ============================================================

function renderDetails(color) {

    if (!detailsPanel) return;


    const intel =
        getIntel(color);


    const variations =
        getColorVariations(
            color.hex
        );


    const harmonies =
        getHarmonies(
            color.hex
        );


    const whiteContrast =
        getContrastRatio(
            color.hex,
            "#FFFFFF"
        ).toFixed(2);


    const blackContrast =
        getContrastRatio(
            color.hex,
            "#000000"
        ).toFixed(2);


    detailsPanel.innerHTML = `

        <section class="color-hero">

            <div
                class="color-preview"
                style="background: ${color.hex};"
            ></div>


            <div class="color-hero-info">

                <button
                    class="color-hex-badge"
                    id="copyHex"
                >
                    ${color.hex}
                </button>


                <h1>
                    ${color.name}
                </h1>


                <div class="color-meta">

                    <span>
                        RGB(${intel.rgb.r}, ${intel.rgb.g}, ${intel.rgb.b})
                    </span>

                    <span>
                        HSL(${intel.hsl.h}°, ${intel.hsl.s}%, ${intel.hsl.l}%)
                    </span>

                    <span>
                        ${getColorFamily(color.hex)}
                    </span>

                    <span>
                        ${intel.temp}
                    </span>

                </div>

            </div>

        </section>


        <section class="color-intelligence-grid">

            <article class="intel-card">

                <h3>Psychology</h3>

                <p>${intel.psych}</p>

            </article>


            <article class="intel-card">

                <h3>Meaning</h3>

                <p>${intel.meaning}</p>

            </article>


            <article class="intel-card">

                <h3>Applications</h3>

                <p>${intel.apps}</p>

            </article>


            <article class="intel-card wide">

                <h3>Historical Context</h3>

                <p>${intel.history}</p>

            </article>


            <article class="intel-card wide">

                <h3>Why Use It?</h3>

                <p>${intel.whyUse}</p>

            </article>

        </section>


        <section class="catalog-section">

            <h2>Color Variations</h2>


            <div class="harmony-grid">

                ${createHarmonyCard(
                    "Original",
                    color.hex
                )}

                ${createHarmonyCard(
                    "Lighter",
                    variations.lighter
                )}

                ${createHarmonyCard(
                    "Darker",
                    variations.darker
                )}

                ${createHarmonyCard(
                    "Muted",
                    variations.muted
                )}

                ${createHarmonyCard(
                    "More Saturated",
                    variations.saturated
                )}

            </div>

        </section>


        <section class="catalog-section">

            <h2>Color Harmonies</h2>


            <div class="harmony-grid">

                ${createHarmonyCard(
                    "Complementary",
                    harmonies.complementary
                )}

                ${createHarmonyCard(
                    "Analogous",
                    harmonies.analogous[0]
                )}

                ${createHarmonyCard(
                    "Analogous",
                    harmonies.analogous[1]
                )}

                ${createHarmonyCard(
                    "Triadic",
                    harmonies.triadic[0]
                )}

                ${createHarmonyCard(
                    "Triadic",
                    harmonies.triadic[1]
                )}

            </div>

        </section>


        <section class="catalog-section">

            <h2>Accessibility</h2>


            <div class="color-intelligence-grid">

                <article class="intel-card">

                    <h3>White Text</h3>

                    <p>
                        ${whiteContrast}:1 contrast ratio
                    </p>

                </article>


                <article class="intel-card">

                    <h3>Black Text</h3>

                    <p>
                        ${blackContrast}:1 contrast ratio
                    </p>

                </article>


                <article class="intel-card">

                    <h3>Recommended</h3>

                    <p>
                        ${
                            getBestTextColor(color.hex) === "#FFFFFF"

                                ? "White Text"

                                : "Black Text"
                        }
                    </p>

                </article>

            </div>

        </section>
    `;


    document
        .getElementById("copyHex")
        ?.addEventListener(
            "click",
            () => copyToClipboard(color.hex)
        );


    detailsPanel
        .querySelectorAll(
            "[data-copy]"
        )
        .forEach(item => {

            item.addEventListener(
                "click",
                () => {

                    copyToClipboard(
                        item.dataset.copy
                    );
                }
            );
        });
}


// ============================================================
// HARMONY CARD
// ============================================================

function createHarmonyCard(label, hex) {

    return `

        <button
            class="harmony-card"
            data-copy="${hex}"
            type="button"
        >

            <div
                class="harmony-preview"
                style="background: ${hex};"
            ></div>


            <div class="harmony-info">

                <strong>
                    ${label}
                </strong>

                <span>
                    ${hex}
                </span>

            </div>

        </button>
    `;
}


// ============================================================
// EMPTY DETAILS STATE
// ============================================================

function renderEmptyState() {

    if (!detailsPanel) return;


    detailsPanel.innerHTML = `

        <div class="catalog-empty">

            <div>

                <h2>
                    Select a Color
                </h2>

                <p>
                    Choose a color from the list to explore its
                    psychology, harmonies, variations, and accessibility.
                </p>

            </div>

        </div>
    `;
}


// ============================================================
// SEARCH
// ============================================================

function updateCatalog() {

    const searchTerm =

        searchInput

            ? searchInput.value
                .trim()
                .toLowerCase()

            : "";


    filteredColors =

        colorData.filter(color =>

            color.name
                .toLowerCase()
                .includes(searchTerm)

            ||

            color.hex
                .toLowerCase()
                .includes(searchTerm)
        );


    renderColorList();


    if (

        filteredCount

    ) {

        filteredCount.textContent =
            `${filteredColors.length} found`;
    }
}


// ============================================================
// EVENT LISTENERS
// ============================================================

if (searchInput) {

    searchInput.addEventListener(

        "input",

        updateCatalog
    );
}


// ============================================================
// INITIAL LOAD
// ============================================================

if (colorCount) {

    colorCount.textContent =
        `${colorData.length} Colors`;
}


if (filteredCount) {

    filteredCount.textContent =
        `${filteredColors.length} found`;
}


renderColorList();


if (colorData.length > 0) {

    selectedColor =
        colorData[0];


    renderColorList();

    renderDetails(selectedColor);

} else {

    renderEmptyState();
}