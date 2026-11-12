# PRIZM
## Complete Website Project Specification

---

# 1. PROJECT OVERVIEW

**Prizm** is an interactive color exploration and color utility website designed to make color easier to understand, analyze, create, compare, combine, and use.

The website combines several types of functionality into one consistent system:

- Interactive color exploration
- Color conversion
- Color harmony generation
- Color theory education
- Individual color information
- Color accessibility analysis
- Colorblindness simulation `(Protanopia, Deuteranopia, Tritanopia, Achromatopsia)`
- Palette generation
- Color mixing
- Design visualization
- CSS generation
- Contrast checking
- Color and palette saving
- Customizable application settings

Prizm should feel like a modern, polished application rather than a collection of disconnected web pages. Every page should share the same visual language, navigation system, component styling, animations, and interaction patterns.

The project is intended to be both:

1. **A practical color tool**, where users can quickly work with colors and palettes.
2. **An educational platform**, where users can understand the mathematics, technology, and theory behind color.

The website should avoid looking overly corporate, overly generic, or like a basic online color picker. The visual design should feel modern, technical, creative, and interactive.

---

# 2. CORE DESIGN PHILOSOPHY

Prizm is built around the idea that color tools should not simply output numbers.

A user should be able to:

- Pick a color
- Understand what the color means
- See how it converts between systems
- Adjust it precisely
- Explore related colors
- Generate harmonies
- Test accessibility
- Simulate colorblindness
- Mix colors together
- Save the color
- Build palettes around it
- Use the resulting colors in a design

The website should make these actions feel connected.

For example, selecting a color in the **Color Explorer** should not just produce a HEX code. That color should become the foundation for:

- RGB values
- HSL values
- HSV values
- HWB values
- CMYK approximations
- OKLCH values
- Accessibility information
- Contrast ratios
- Colorblindness simulations `(Protanopia, Deuteranopia, Tritanopia, Achromatopsia)`
- Harmonies `(Monochromatic, Analogous, Complementary, Split-Complementary, Triadic, Tetradic/Square)`
- Tints and shades
- Similar colors
- Technical conversions
- Color information

The application should prioritize visual feedback. Changes should update immediately whenever possible.

---

# 3. VISUAL IDENTITY

## 3.1 Website Name

**Prizm**

The name is associated with:

- Light
- Color separation
- Spectrums
- Refraction
- Scientific color exploration

The brand should use a professional custom identity and should not rely on a generic placeholder letter or random icon.

The logo and branding should eventually be finalized as an official Prizm visual identity.

---

# 4. PRIMARY COLOR SYSTEM

The preferred dark theme uses the following CSS variables:

```css
:root {
    --background: #0B0F19;
    --surface: #121826;
    --panel: #181F2E;
    --border: #283244;

    --text: #E5E7EB;
    --text-secondary: #94A3B8;

    --success: #22C55E;
    --warning: #F59E0B;
    --danger: #EF4444;

    --accent: #E0AF68;

    --accent-purple: #8B75C9;
    --accent-coral: #E58B72;
    --accent-green: #65BFA5;
    --accent-blue: #75A9D6;
    --accent-gold: #D6A85F;
}
```

## 4.1 Color Usage

### Background

```css
--background: #0B0F19;
```

Used for the main application background.

This should be a very dark blue-gray rather than pure black.

---

### Surface

```css
--surface: #121826;
```

Used for secondary background areas and elevated surfaces.

Examples:

- Sidebars
- Navigation areas
- Larger containers

---

### Panel

```css
--panel: #181F2E;
```

Used for cards and interactive content areas.

Examples:

- Explorer cards
- Information panels
- Settings sections
- Palette cards
- Modal interiors

---

### Border

```css
--border: #283244;
```

Used for subtle boundaries between interface components.

Borders should generally be understated rather than bright or highly visible.

---

### Primary Text

```css
--text: #E5E7EB;
```

Used for primary headings and important content.

---

### Secondary Text

```css
--text-secondary: #94A3B8;
```

Used for descriptions, labels, supporting information, and less important text.

---

### Status Colors

```css
--success: #22C55E;
--warning: #F59E0B;
--danger: #EF4444;
```

Used consistently for:

- Success states
- Warnings
- Errors
- Accessibility results
- Validation feedback

---

### Accent Colors

The website supports multiple accent colors.

```css
--accent-purple: #8B75C9;
--accent-coral: #E58B72;
--accent-green: #65BFA5;
--accent-blue: #75A9D6;
--accent-gold: #D6A85F;
```

The settings system should allow the user to select from preset accent colors.

The accent system should affect major interactive elements such as:

- Active navigation states
- Buttons
- Slider fills
- Focus states
- Selected controls
- Important highlights

---

# 5. GLOBAL APPLICATION LAYOUT

Prizm should function as a cohesive application with a persistent navigation system.

The general structure includes:

- Top branding area
- Persistent sidebar navigation
- Main application workspace
- Responsive content layout

The sidebar is intended to remain visible rather than functioning as a permanently hidden hamburger menu on desktop layouts.

Navigation categories include:

## Workspace

- Home
- Color Explorer
- Color Harmony
- Color Pairing

## Learn

- Color Theory

## Tools

- Quick Create
- Contrast Checker
- Design Preview
- CSS Generator

## Footer / Personal Storage

- Saved Palettes
- Settings

Navigation items should have:

- Icons
- Labels
- Active states
- Hover states
- Optional tooltips

The active page should be visually identifiable.

---

# 6. INTERACTION PHILOSOPHY

Prizm should avoid relying on default browser interactions whenever a custom application interface would provide a better experience.

## Native browser dialogs should generally be avoided.

This includes avoiding basic browser implementations of:

```javascript
alert()
```

```javascript
confirm()
```

```javascript
prompt()
```

Instead, the website should use custom components styled consistently with the Prizm interface.

These components include:

- Custom modals
- Custom confirmation dialogs
- Custom toast notifications
- Custom dropdown menus
- Custom color pickers
- Custom sliders
- Custom input controls
- Custom notifications
- Custom validation messages

The entire application should feel visually consistent.

A browser popup that suddenly appears with a completely different operating system style should be avoided.

---

# 7. TOAST NOTIFICATIONS

The website should use custom toast notifications for lightweight feedback.

Examples include:

- Color copied
- HEX code copied
- Palette saved
- Color saved
- Settings reset
- File downloaded
- Palette deleted

The toast should:

- Appear without blocking the interface
- Animate into view
- Remain visible briefly
- Automatically disappear
- Match the website's dark visual style

A standard toast container may include:

```html
<div class="toast" id="toast">Copied</div>
```

The JavaScript system should allow different messages to be displayed dynamically.

---

# 8. MODAL SYSTEM

Custom modals should be used for actions that require focused user interaction.

Examples include:

- Choosing a custom color
- Confirming destructive actions
- Creating a palette
- Editing saved colors
- Advanced options

Modals should include:

- Dark overlay/background
- Clear close button
- Escape-key support where appropriate
- Click-outside handling where appropriate
- Smooth opening and closing transitions

The modal styling should match the rest of the application.

---

# 9. CUSTOM COLOR PICKER

The website should use a custom color picker instead of relying exclusively on the browser's native color picker.

The color picker should include:

- Saturation/value selection area
- Hue slider
- Live color preview
- HEX input
- RGB inputs
- Apply button
- Cancel button
- Close button

The RGB inputs should visually behave as one unified control.

For example:

```text
rgb(139, 117, 201)
```

The individual Red, Green, and Blue inputs should not appear as three unrelated boxes with separate borders.

Instead, the overall RGB input container should provide the visible structure.

The HEX input should support:

```text
#8B75C9
```

The user should be able to type valid values manually.

Changing values should update the picker state appropriately.

The color picker should be used throughout the website wherever custom color selection is required.

---

# 10. COLOR EXPLORER

The **Color Explorer** is one of the main features of Prizm.

It is designed as the central color analysis tool.

## 10.1 Main Color Display

The page contains a large primary color swatch.

The swatch should:

- Display the currently selected color
- Be visually prominent
- Be clickable
- Open the custom color picker
- Update immediately when a color changes

A button such as:

```text
Choose a color
```

may appear inside or alongside the main display.

---

# 11. COLOR VALUE DISPLAY

The Color Explorer displays multiple color formats.

Each format should be easy to read and copy.

Supported displays include:

- HEX
- RGB
- HSL
- CMYK
- OKLCH
- HWB

Future or expanded support may include:

- HSV/HSB
- PMS approximations or reference information

Each value section should contain:

- Format label
- Current value
- Copy button

For example:

```text
HEX
#8B75C9
[Copy]
```

Clicking the copy button should:

1. Copy the value.
2. Display a custom toast notification.

---

# 12. COLOR ADJUSTMENTS

The Color Explorer includes interactive adjustment modes.

The primary modes include:

- HSL
- RGB
- HWB

Users can switch between modes using tabs.

Only the active control group should be displayed.

---

## 12.1 HSL Controls

The HSL tab includes:

- Hue
- Saturation
- Lightness

Hue range:

```text
0–360
```

Saturation range:

```text
0–100%
```

Lightness range:

```text
0–100%
```

Adjustments should update the selected color in real time.

---

## 12.2 RGB Controls

The RGB tab includes:

- Red
- Green
- Blue

Each channel ranges from:

```text
0–255
```

Adjustments should update the selected color in real time.

---

## 12.3 HWB Controls

The HWB tab includes:

- Hue
- Whiteness
- Blackness

Hue range:

```text
0–360
```

Whiteness and Blackness range:

```text
0–100%
```

---

# 13. TECHNICAL COLOR CONVERSIONS

The Color Explorer should include a technical conversions section.

This area provides more detailed representations of the selected color.

The section is intended to help users understand how one color is represented mathematically across different systems.

Potential conversions include:

- HEX
- RGB
- HSL
- HSV
- HWB
- CMYK
- OKLCH
- Other useful color-space representations

The conversion system should update dynamically whenever the active color changes.

---

# 14. COLORBLINDNESS SIMULATION

The Color Explorer should include a visual accessibility section for colorblindness.

Supported viewing modes include:

- Normal vision
- Deuteranopia
- Protanopia
- Tritanopia
- Achromatopsia

The interface should allow the user to select a mode.

The selected mode should update a color preview or generated palette showing how colors may appear under that type of color vision deficiency.

This feature should be implemented using appropriate color transformation mathematics rather than simply applying arbitrary visual filters.

---

# 15. COLOR HARMONY

Prizm supports standard color harmony systems based on mathematical angular relationships around the color wheel.

Supported harmony types include:

- Complementary
- Analogous
- Triadic
- Split-Complementary
- Tetradic / Square
- Monochromatic

Harmony calculations should be generated from the selected base color.

---

## 15.1 Complementary

The complementary color is generally calculated using an opposite hue relationship:

```text
Hue + 180°
```

---

## 15.2 Analogous

Analogous colors are positioned near the base hue.

The implementation may use predefined angular offsets around the color wheel.

---

## 15.3 Triadic

Triadic relationships divide the color wheel into three equal sections.

Typical angular spacing:

```text
120°
```

---

## 15.4 Split-Complementary

The complementary relationship is divided into two nearby hues surrounding the opposite color.

---

## 15.5 Tetradic / Square

Four colors are positioned around the color wheel using evenly distributed angular relationships.

---

## 15.6 Monochromatic

Monochromatic palettes are generated through controlled variations in:

- Lightness
- Saturation
- Potentially other color-space dimensions

---

# 16. TINTS AND SHADES

The Color Explorer should generate variations of the active color.

This includes:

- Tints
- Base color
- Shades

Tints are created by moving toward white.

Shades are created by moving toward black.

The resulting colors should be displayed visually as a sequence of swatches.

---

# 17. SIMILAR COLORS

The Explorer should include a Similar Colors section.

This feature identifies colors that are visually related to the selected color.

Possible criteria include:

- Similar hue
- Similar saturation
- Similar lightness
- Color distance in an appropriate color space

The long-term implementation should prioritize perceptual usefulness rather than simply finding nearby raw RGB values.

---

# 18. ACCESSIBILITY ANALYSIS

The Color Explorer should include an accessibility section.

At minimum, it should calculate:

- Contrast against white
- Contrast against black
- Recommended text color

Contrast should use the standard contrast ratio scale:

```text
1:1
```

through:

```text
21:1
```

Examples:

```text
Black on White = 21:1
```

The interface should clearly indicate which text color provides better readability.

---

# 19. COLOR INFORMATION

A sidebar information panel should provide useful information about the currently selected color.

Potential information includes:

- Color family
- General hue description
- Brightness
- Saturation characteristics
- Warm vs. cool classification
- Other useful descriptors

The descriptions should be generated using meaningful color ranges rather than random text.

For example, descriptive classification may be based on ranges of:

- Hue
- Saturation
- Lightness

---

# 20. QUICK COLORS

The Color Explorer should provide preset colors.

These allow users to immediately explore common starting colors.

Preset examples include:

- Red
- Orange
- Yellow
- Green
- Cyan
- Blue
- Purple
- Pink
- White
- Black

Selecting a preset should immediately update the active color.

---

# 21. CURRENT COLOR SUMMARY

The Explorer sidebar should contain a summary of the currently active color.

This includes:

- Color swatch
- HEX value
- Brief instructions or status

The summary should update whenever the active color changes.

---

# 22. COLOR MIXER

The Color Mixer is an interactive tool for combining multiple colors.

The Color Mixer is accessed from the Color Explorer through a dedicated section and button.

The mixer should open as a full-screen application panel rather than navigating to an unfinished or visually disconnected interface.

---

# 23. COLOR MIXER LAYOUT

The mixer should contain:

## Left Side

Input colors and controls.

## Right Side

The resulting mixed color and its information.

---

# 24. COLOR MIXER INPUTS

The mixer should provide several methods for adding colors.

## Quick Colors

Preset swatches should allow users to quickly add colors.

Examples include:

```text
Red
Orange
Yellow
Green
Cyan
Blue
Purple
Pink
White
Black
```

---

## Custom Color

Users should be able to open the custom Prizm color picker.

The selected color can then be added to the active mix.

---

## Active Colors

The user's current mix should display a list of active colors.

Each active color should support:

- Color preview
- HEX value
- Amount/percentage control
- Removal

---

# 25. COLOR MIXER AMOUNTS

Each color should have a percentage contribution.

For example:

```text
Red     40%
Blue    60%
```

The interface should use custom range sliders.

The percentage should update visually while dragging.

The final color should update in real time.

The slider itself should visually reflect its current value through a custom fill.

---

# 26. COLOR MIXER RESULT

The result area should display:

- Large mixed color swatch
- HEX
- RGB
- HSL

It should also include a gradient or visual representation of the input colors being combined.

The resulting color should update whenever:

- A color is added
- A color is removed
- An amount changes

---

# 27. COLOR THEORY PAGE

The Color Theory page is the educational component of Prizm.

It should explain how color systems work in a way that is understandable without removing the underlying technical detail.

Topics include:

- RGB
- HEX
- HSL
- Other color systems
- Color wheel mathematics
- Harmony
- Angular calculations
- Additive color mixing
- Accessibility concepts
- Difference between the RGB system vs the RYB system.

---

# 28. RGB EDUCATIONAL CONTENT

The RGB section should explain that RGB uses:

- Red
- Green
- Blue

light channels.

RGB is an additive color system used by electronic displays.

Values are represented as:

```text
rgb(R, G, B)
```

Each standard channel ranges from:

```text
0–255
```

This corresponds to:

```text
256 possible values
```

per channel.

With three channels:

```text
256 × 256 × 256 = 16,777,216
```

possible combinations.

The reason the maximum value is 255 is related to 8-bit digital storage:

```text
2⁸ = 256 possible values
```

Since counting begins at zero:

```text
0–255
```

Examples include:

```text
rgb(255, 0, 0)
```

Red.

```text
rgb(0, 255, 0)
```

Green.

```text
rgb(0, 0, 255)
```

Blue.

```text
rgb(255, 0, 255)
```

Magenta.

The page should also explain that RGB is not capable of representing every color perceivable by the human visual system.

---

# 29. RGB COLOR MIXER LINK

The RGB educational section should include an interactive button that sends the user into the Color Mixer.

The mixer should launch with three preset colors:

```text
#FF0000
#00FF00
#0000FF
```

These represent:

- Red
- Green
- Blue

This creates a direct educational connection between learning about RGB and experimenting with additive color relationships.

---

# 30. HEX EDUCATIONAL CONTENT

The HEX section should explain that hexadecimal color notation is a compact representation of RGB information.

HEX uses base 16.

Its characters are:

```text
0–9
A–F
```

Where:

```text
A = 10
B = 11
C = 12
D = 13
E = 14
F = 15
```

A standard web color is written as:

```text
#RRGGBB
```

Each pair represents one RGB channel.

For example:

```text
#FF00FF
```

is equivalent to:

```text
rgb(255, 0, 255)
```

The values:

```text
00
```

represent zero intensity.

The values:

```text
FF
```

represent maximum intensity.

---

# 31. HEX EXAMPLE

The Color Theory page should include practical examples.

For example:

```text
#16A8D9
```

converts to:

```text
rgb(22, 168, 217)
```

This demonstrates how:

```text
16
```

represents relatively low red,

```text
A8
```

represents a high green value,

and:

```text
D9
```

represents an even higher blue value.

The result is a bright cyan/sky-blue color.

The educational content should help users develop an intuitive understanding of how HEX values relate to visible colors.

---

# 32. COLOR CATALOG

The Color Catalog is intended to provide a searchable collection of named colors.

The planned database contains more than 550 colors.

A source/reference dataset may be based on:

Coolors color collections.

Each color entry should include:

- Color name
- HEX code
- Color preview
- Description
- Brief history where available
- Psychology
- Common meaning
- Applications
- Accessibility information
- Contrast information
- Colorblindness information

The catalog should support searching and browsing.

---

# 33. COLOR CATALOG DESCRIPTORS

Color descriptions should be generated using logical ranges rather than arbitrary wording.

Potential classification variables include:

- Hue
- Saturation
- Lightness

Examples include identifying whether a color is:

- Red
- Orange
- Yellow
- Green
- Cyan
- Blue
- Purple
- Pink

Additional descriptors may include:

- Bright
- Dark
- Muted
- Vibrant
- Pale
- Deep

---

# 34. COLOR CATALOG ACCESSIBILITY

Each catalog color should be tested against:

- White backgrounds
- Black backgrounds

The catalog should show contrast information clearly.

Colorblindness simulation should also be available.

---

# 35. COLOR HARMONY PAGE

The dedicated Color Harmony page should focus on generating and understanding color relationships.

Supported systems include:

- Monochromatic
- Analogous
- Complementary
- Split-Complementary
- Triadic
- Tetradic / Square

The page should allow users to:

- Select or enter a base color
- Choose a harmony type
- Generate the resulting palette
- View the colors visually
- Copy individual colors
- Save results

---

# 36. QUICK CREATE

Quick Create is intended for fast palette generation.

The user selects:

1. A starting color.
2. A harmony type.

The application automatically generates a five-color palette.

Supported harmony types include:

- Monochromatic
- Analogous
- Complementary
- Split-Complementary
- Triadic
- Tetradic / Square

---

# 37. QUICK CREATE SWATCH INTERACTION

The generated palette should contain five interactive swatches.

Each swatch should be clickable.

Clicking a swatch should trigger a vertical flip animation.

The flipped side should display actions such as:

- Copy HEX
- Save Color

The animation should feel smooth and intentional.

---

# 38. ADVANCED HARMONY GENERATOR

A more detailed harmony generation interface should allow users to:

1. Enter a color.
2. Select the input format.

Supported input formats:

- HEX
- RGB
- HSL

The user then selects a harmony type.

The application generates the resulting harmony palette.

Actions should include:

- Copy Palette
- Save Palette

---

# 39. PALETTE MAKER

The Palette Maker allows users to manually create custom palettes.

The primary palette limit is:

```text
Up to 5 colors
```

Users should be able to:

- Add colors
- Remove colors
- Reorder colors where practical
- Choose custom colors
- Adjust colors
- Save palettes

---

# 40. DESIGN VISUALIZER

The Palette Maker should include a design visualization feature.

The generated palette should be applied to a sample webpage or interface.

This allows users to see how the palette behaves in a realistic design.

The visualization may include:

- Background
- Header
- Cards
- Buttons
- Text
- Accent elements

The goal is to demonstrate whether a palette actually works in a real interface.

---

# 41. CSS GENERATOR

The CSS Generator should create useful CSS output based on selected colors or palettes.

Potential output includes:

```css
:root {
    --primary: #XXXXXX;
    --secondary: #XXXXXX;
    --accent: #XXXXXX;
}
```

Users should be able to copy generated CSS.

The output should be useful for real web development rather than simply displaying raw colors.

---

# 42. PALETTE GRADER

The Palette Grader evaluates the quality and usability of a palette.

The analysis should include:

- Contrast
- Contrast ratios
- Readability
- Accessibility concerns
- Colorblindness considerations

The standard contrast ratio scale should range from:

```text
1:1
```

to:

```text
21:1
```

The grader should provide understandable feedback rather than simply presenting unexplained numbers.

---

# 43. CONTRAST CHECKER

The dedicated Contrast Checker allows users to compare colors.

Users should be able to:

- Select foreground color
- Select background color
- View contrast ratio
- See live text previews
- Receive readability feedback

The interface should visually demonstrate the combination.

---

# 44. COLOR PAIRING

The Color Pairing page should help users evaluate whether two or more colors work together.

Potential analysis includes:

- Visual compatibility
- Contrast
- Harmony relationship
- Accessibility
- Colorblindness concerns

This page should complement the technical Contrast Checker by providing broader color relationship information.

---

# 45. DESIGN PREVIEW

The Design Preview page should allow palettes and colors to be applied to realistic interface components.

The purpose is to answer:

```text
What would this actually look like in a design?
```

The preview should include representative elements such as:

- Headers
- Buttons
- Cards
- Text
- Backgrounds
- Navigation

---

# 46. SAVED COLORS

Users should be able to save individual colors locally.

Saved color data should include:

- Color value
- HEX code
- Other useful metadata

Saved colors should remain available locally unless cleared.

---

# 47. SAVED PALETTES

Users should be able to save generated and custom palettes.

Saved palettes should remain available on the local device.

The Saved Palettes area should allow users to:

- View saved palettes
- Open palettes
- Copy palettes
- Export palettes
- Delete palettes
- Create new palettes directly

---

# 48. LOCAL STORAGE

The application should support saving user-generated information locally.

Possible stored data includes:

- Saved colors
- Saved palettes
- Theme preferences
- Accent preferences
- Other relevant settings

The initial implementation should not require an account or external database.

---

# 49. EXPORTING COLORS AND PALETTES

Users should be able to export saved color information.

Supported formats include:

- CSS
- TXT

Examples:

```css
--color-1: #FF0000;
--color-2: #00FF00;
--color-3: #0000FF;
```

Or:

```text
#FF0000
#00FF00
#0000FF
```

The export process should use custom Prizm interface feedback rather than browser alerts.

---

# 50. SETTINGS

The Settings page allows users to customize the application.

Primary options include:

- Light mode
- Dark mode
- Accent color selection
- Clear saved palettes
- Clear saved colors
- Reset settings

---

# 51. THEME SYSTEM

The website should support at least:

- Dark mode
- Light mode

The default design language is strongly based around the dark theme.

Theme switching should update the entire application consistently through CSS variables.

Hardcoded colors should be minimized where possible.

---

# 52. ACCENT COLOR SETTINGS

Users should be able to select from approximately five preset accent colors.

These correspond to the established accent palette:

- Purple
- Coral
- Green
- Blue
- Gold

Changing the accent should affect major interactive states consistently.

---

# 53. CLEARING SAVED DATA

Destructive actions should not immediately delete user data without feedback.

The application should use a custom confirmation modal.

Examples:

```text
Clear all saved palettes?
```

Buttons may include:

```text
Cancel
```

and:

```text
Clear
```

The confirmation dialog should match the Prizm visual design.

---

# 54. RESET SETTINGS

The user should be able to restore default settings.

This should also use an appropriate confirmation interaction.

---

# 55. RESPONSIVE DESIGN

The website should eventually function across multiple screen sizes.

The desktop layout prioritizes:

- Persistent sidebar
- Large main workspace
- Secondary information panels

Smaller screens may adapt through:

- Collapsible layouts
- Repositioned sidebars
- Stacked cards
- Responsive controls

Responsiveness should not simply shrink the desktop interface until it becomes unusable.

---

# 56. UI COMPONENT CONSISTENCY

The following components should follow a consistent design system:

- Buttons
- Cards
- Inputs
- Sliders
- Dropdowns
- Modals
- Toasts
- Tabs
- Navigation links
- Swatches
- Copy buttons
- Confirmation dialogs

The goal is for every component to clearly look like part of the same application.

---

# 57. SLIDER DESIGN

Range sliders should use custom styling.

They should avoid looking like unstyled browser defaults.

Slider components should support:

- Track
- Filled portion
- Thumb
- Dynamic updates

For color-related sliders, visual styling may represent the color dimension being adjusted.

Examples include:

- Hue spectrum
- Saturation gradient
- Lightness gradient

---

# 58. DROPDOWN DESIGN

Dropdowns should use custom styling when appropriate.

They should visually match:

- Cards
- Inputs
- Borders
- Accent colors
- Typography

Native browser dropdown styling should be avoided when it creates an inconsistent appearance.

---

# 59. BUTTON DESIGN

Buttons should have clear states:

- Default
- Hover
- Active
- Focus
- Disabled

Important actions should use the active accent color.

Dangerous actions should use:

```css
--danger
```

Secondary actions should be visually quieter.

---

# 60. INPUT VALIDATION

Color inputs should validate user-entered values.

Examples:

### HEX

Valid:

```text
FF0000
#FF0000
```

Invalid entries should receive clear visual feedback.

### RGB

Each channel must remain within:

```text
0–255
```

### HSL

Hue:

```text
0–360
```

Saturation and Lightness:

```text
0–100%
```

Validation feedback should use custom inline messaging or Prizm-styled interface components.

---

# 61. ANIMATIONS

Animations should enhance interaction without becoming distracting.

Examples include:

- Modal transitions
- Toast appearance
- Palette swatch flips
- Button hover states
- Page panel transitions
- Color changes
- Tab transitions

Animations should generally be smooth and relatively quick.

---

# 62. ACCESSIBILITY REQUIREMENTS

Prizm itself should follow good accessibility practices.

Important considerations include:

- Keyboard navigation
- Focus states
- Readable text
- Sufficient contrast
- Button labels
- ARIA labels where appropriate
- Avoiding color as the only indicator of meaning

---

# 63. TECHNICAL ARCHITECTURE

The project should maintain separation between:

- HTML structure
- CSS styling
- JavaScript functionality

Large amounts of JavaScript should not be unnecessarily embedded inside HTML body markup.

JavaScript should be organized into understandable systems.

Examples of logical modules include:

- Color conversion
- Color picker
- Color Explorer
- Harmony generation
- Color Mixer
- Accessibility calculations
- Storage
- Settings
- UI notifications

The exact file structure can evolve, but functionality should remain organized rather than becoming one massive unmanageable script.

---

# 64. CURRENT COLOR EXPLORER PAGE STRUCTURE

The current Color Explorer concept includes:

## Main Workspace

- Main color display
- Color value cards
- Color adjustment controls
- Technical conversions
- Colorblindness
- Harmony
- Tints and Shades
- Similar Colors
- Accessibility
- Color Mixer entry

## Sidebar

- Color Information
- Quick Colors
- Current Color Summary

## Custom Color Picker Modal

- Saturation/value area
- Hue slider
- Preview
- HEX input
- RGB input
- Cancel
- Apply

## Full-Screen Color Mixer

- Header
- Close button
- Input color area
- Quick colors
- Custom color selection
- Active mix
- Amount controls
- Result swatch
- HEX/RGB/HSL values
- Blend visualization

---

# 65. CURRENT DEVELOPMENT PRIORITIES

The most important requirement is that existing pages remain structurally stable as features are added.

Before adding more large features:

1. Existing HTML, CSS, and JavaScript selectors should be verified.
2. Every JavaScript ID should correspond to an actual HTML element.
3. Every event listener should handle missing elements safely where necessary.
4. Syntax errors must be eliminated before debugging visual behavior.
5. Major features should be tested independently before combining them.
6. The Color Explorer should be stabilized before expanding the rest of the application.

A single JavaScript syntax error can prevent an entire script file from loading, making every interactive feature appear broken.

Therefore, the project should avoid repeatedly stacking large patches onto unstable code.

---

# 66. DEVELOPMENT QUALITY REQUIREMENTS

Future development should prioritize:

- Stable functionality
- Consistent IDs
- Consistent class names
- Clean separation of responsibilities
- Avoiding duplicate event listeners
- Avoiding conflicting functions
- Clear state management

Whenever a feature is modified, its dependencies should be checked.

For example, if an element ID changes:

```html
id="colorMixerPage"
```

every JavaScript reference to that element must also be updated.

---

# 67. COLOR MATH REQUIREMENTS

Color functionality should use actual mathematical conversions whenever practical.

The project should not fake conversions with manually selected lookup values.

Important systems include:

- HEX ↔ RGB
- RGB ↔ HSL
- RGB ↔ HWB
- RGB ↔ HSV
- RGB ↔ CMYK approximation
- RGB ↔ OKLCH
- Contrast ratio calculations
- Harmony angular calculations
- Colorblindness transformations

Color descriptions may use defined ranges and classification systems.

---

# 68. COLOR SPACE LIMITATIONS

Educational content should acknowledge that different color systems have different capabilities.

Important concepts include:

- RGB is device-oriented and additive.
- RGB does not represent every color humans can perceive.
- HEX is primarily a compact notation for RGB.
- HSL is useful for intuitive adjustment but is not perfectly perceptually uniform.
- CMYK is related to subtractive printing and does not perfectly map from screen RGB.
- Modern perceptual color spaces such as OKLCH can provide more useful uniformity for certain calculations.

---

# 69. LONG-TERM PROJECT GOAL

The finished Prizm website should feel like a complete color application.

A user should be able to enter with no specific knowledge of color and:

1. Choose a color.
2. Learn what its values mean.
3. Adjust it.
4. Convert it.
5. Test it.
6. Explore relationships.
7. Build a palette.
8. Preview that palette.
9. Generate usable CSS.
10. Save the results.

At the same time, a more experienced user should be able to quickly access technical information and practical tools without having to navigate through unnecessary educational content.

---

# 70. COMPLETE FEATURE LIST

## Main Website

- Homepage
- Navigation
- Persistent application layout
- Custom branding

## Color Explorer

- Main interactive swatch
- Custom color picker
- HEX
- RGB
- HSL
- HSV
- HWB
- CMYK
- OKLCH
- Copy functionality
- HSL controls
- RGB controls
- HWB controls
- Technical conversions
- Harmony generation
- Colorblindness simulation
- Tints
- Shades
- Similar colors
- Accessibility analysis
- Contrast against white
- Contrast against black
- Recommended text color
- Color information
- Quick presets
- Current color summary

## Color Mixer

- Full-screen interface
- Preset colors
- Custom colors
- Multiple active colors
- Percentage amounts
- Custom sliders
- Live mixed result
- HEX output
- RGB output
- HSL output
- Blend visualization

## Color Harmony

- Monochromatic
- Analogous
- Complementary
- Split-Complementary
- Triadic
- Tetradic / Square

## Color Theory

- RGB education
- HEX education
- HSL education
- Additional color systems
- Color wheel education
- Harmony mathematics
- Angular relationships
- Interactive RGB → Color Mixer entry

## Color Catalog

- 550+ colors
- Names
- HEX values
- Search/browsing
- Descriptions
- History
- Psychology
- Meaning
- Applications
- Accessibility
- Contrast
- Colorblindness

## Quick Create

- Five-color generation
- Harmony selection
- Interactive swatches
- Flip animation
- Copy HEX
- Save Color

## Advanced Harmony Generator

- HEX input
- RGB input
- HSL input
- Harmony selection
- Generated palette
- Copy palette
- Save palette

## Palette Maker

- Up to five colors
- Custom palette creation
- Editing
- Saving

## Design Visualizer

- Sample webpage
- Palette visualization
- Interface preview

## CSS Generator

- Generated CSS variables
- Copyable output

## Palette Grader

- Contrast analysis
- Ratio analysis
- Accessibility feedback
- Colorblindness checking

## Contrast Checker

- Foreground selection
- Background selection
- Ratio calculation
- Readability feedback
- Live preview

## Color Pairing

- Compatibility analysis
- Harmony analysis
- Accessibility analysis

## Saved Colors

- Local storage
- View
- Delete
- Export

## Saved Palettes

- Local storage
- View
- Edit
- Delete
- Export
- Create new palette

## Settings

- Dark mode
- Light mode
- Accent presets
- Clear saved colors
- Clear saved palettes
- Reset settings

## Profile

 - Create account
 - Sign In/Up
 - Email + SMS verification codes
 - Sign In/Up with Google, Apple, Microsoft, **OR** Email/Phone Number/Username
 - Add friends using username
 - Socials Links (Instagram, Dribbble, Twitter/X, Website)
 - Create posts of custom colors/palettes
 - Profile picture can be uploaded _or_ generated with AI using a prompt.

## Prizm AI

 - Work in progress

---

# 71. FINAL PROJECT STANDARD

The completed Prizm website should not feel like a collection of basic color calculators.

It should feel like a unified interactive color environment.

Every major interaction should provide visual feedback.

Every page should use the same design language.

Every custom component should feel intentional.

Color should not simply be displayed as data. It should be:

- Explored
- Explained
- Adjusted
- Compared
- Mixed
- Tested
- Connected
- Saved
- Applied

**Prizm is intended to be a complete color exploration, education, creation, and analysis platform.**
