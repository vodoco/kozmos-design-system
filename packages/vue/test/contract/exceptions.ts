/**
 * Where a Vue part says something differently from its React part on
 * purpose, by the finding's id (`KozmosButton.size:type`), with the reason.
 * An exception that no longer matches a finding fails the contract, so the
 * list never outlives what it excuses.
 */
export const EXCEPTIONS: Record<string, string> = {
  // React's SplitButton items take `label` and `icon` as ReactNodes; Vue has
  // no ReactNode, so KozmosSplitButtonMenuAction takes the label as text or
  // a VNode and the icon as a Vue component or a VNode, what Vue draws in a
  // row. Every other field is React's (SplitButton/types.ts), and
  // split-button.parity.spec.ts draws items with icons and labels in both.
  "KozmosSplitButton.menuItems:type":
    "Vue's KozmosSplitButtonMenuItem is React's SplitButtonMenuItem but for an action's `label` (text or a VNode) and `icon` (a Vue component or a VNode), where React's are ReactNodes; split-button.parity.spec.ts draws them in both",
  // React's onMainClick is given React's synthetic MouseEvent; Vue's
  // mainClick is given the browser's own MouseEvent, as every Vue listener
  // is. split-button.parity.spec.ts presses the main half in both.
  "KozmosSplitButton.onMainClick:payload":
    "Vue's mainClick is given the native MouseEvent where React's onMainClick is given React's synthetic MouseEvent; split-button.parity.spec.ts presses the main half in both",
  // A component type is a value (read-contract.ts, isRenderProp): React's
  // Icon takes a glyph from `@kozmos-ds/icons`, a React component; Vue's
  // takes the same glyph from `@kozmos-ds/icons/vue`, its Vue functional
  // component, which draws the same <svg> (icon.parity.spec.ts, Colors).
  // `@kozmos-ds/vue` imports no React, so it cannot take React's type.
  "KozmosIcon.icon:type":
    "Vue's Icon takes the glyph as @kozmos-ds/icons/vue's Vue component, where React's takes the React entry's; the same <svg> is drawn (icon.parity.spec.ts, Colors)",
  // React's renderItem(index) is a render prop; Vue's is the scoped slot
  // render-item, given one props object, `{ index }`, as a Vue slot is.
  "KozmosGrid.renderItem:render-prop":
    "React's renderItem(index) is Vue's render-item scoped slot, given { index }: a Vue slot takes one props object, not arguments",
  // React's list is ReactNode[]; Vue's has no ReactNode. Each item is a line
  // of text or a VNode (a KozmosLink), what Vue draws inside an <li>, so the
  // same items reach the list in the type Vue writes them in. A slot per item
  // would not be a list prop, and a scoped slot would lose React's shape.
  "KozmosEmptyState.list:type":
    "React's ReactNode[] is Vue's (string | VNode)[]: each item a line of text or a VNode such as a KozmosLink, the same items in the type Vue writes them in",
  // React's DescriptionListItem takes `value` as a node or as `true` and
  // `false`, a yes and a no written in `yesLabel` and `noLabel` (GAP-221).
  // The contract makes the node a `#value` slot, and a slot carries nodes,
  // not a boolean: without a prop, Vue's `yes-label` and `no-label` would
  // name words nothing can ask for. So Vue takes the boolean as a prop of
  // the same name, boolean only, beside the slot.
  "KozmosDescriptionListItem.value:extra-prop":
    "React's boolean `value` (a yes or a no) is Vue's `:value`, beside the `#value` slot that takes its nodes: a slot cannot carry a boolean",
  // React's Input action's toggle takes its icon as a ReactNode; Vue's has
  // no ReactNode, so the toggle's icon is a Vue component (an
  // @kozmos-ds/icons/vue glyph) or a VNode, which draws the same <svg> at
  // the field's end (input.parity.spec.ts, Actions). The rest of the
  // action, copy, toggle and edit, is React's to the letter
  // (Input/types.ts).
  "KozmosInput.action:type":
    "Vue's Input action is React's InputAction but for its toggle's icon, a Vue component or a VNode where React's is a ReactNode; the same <svg> is drawn (input.parity.spec.ts, Actions)",
  "KozmosDescriptionListItem.value:type":
    "Vue's `value` prop is the boolean half of React's `ReactNode | boolean`; the node half is the `#value` slot",
  // A function React's parameter list defaults to, which the contract reads
  // as source text, not a value: the same function is Vue's default.
  // IconButton's counterLabel defaults to `String`, the number alone.
  "KozmosIconButton.counterLabel:default":
    "React's default is the function `String`, which the contract cannot read as a literal; Vue's default is the same `String`, and icon-button.parity.spec.ts reads the count it writes",
  // Rating's itemLabel and valueLabel default to the recipe's English words
  // (recipes/rating.ts), the functions React's parameter list names.
  "KozmosRating.itemLabel:default":
    "React's default is the recipe's defaultRatingItemLabel, a function the contract cannot read as a literal; Vue's default is the same function, and rating.parity.spec.ts reads each option's name",
  // React's SegmentedControlItem's label is a ReactNode; Vue's has no
  // ReactNode, so a segment's label is text or a VNode (an icon beside
  // words, drawn with `h`), what Vue draws inside the segment. The rest of
  // the item, its value and disabled, is React's to the letter
  // (SegmentedControl/types.ts).
  "KozmosSegmentedControl.items:type":
    "Vue's segment is React's SegmentedControlItem but for its label, text or a VNode where React's is a ReactNode; the same segment is drawn (segmented-control.parity.spec.ts)",
  // React's BottomNavigation item takes its icon and badge as ReactNodes;
  // Vue has no ReactNode, so an item's icon and badge are text or a VNode
  // (an icon drawn with `h`), what Vue draws inside the item. Its label,
  // href, disabled, active and onClick are React's to the letter
  // (BottomNavigation/types.ts).
  "KozmosBottomNavigation.items:type":
    "Vue's item is React's BottomNavigation item but for its icon and badge, text or a VNode where React's are ReactNodes; the same bar is drawn (bottom-navigation.parity.spec.ts)",
  // React's Sidebar defaults `variant` in its parameter list to an
  // expression of `collapsed`, which the contract cannot read as a literal.
  // Vue's is unset and read the same way (the recipe's sidebarVariant).
  "KozmosSidebar.variant:default":
    'React\'s default is `collapsed ? "rail" : "expanded"`, an expression the contract cannot read as a literal; Vue\'s is unset and resolved by the same rule, the recipe\'s sidebarVariant (sidebar.parity.spec.ts draws each pair)',
  // React's formatValue(value) is a render prop; Vue's is the scoped slot
  // formatValue, given one props object, `{ value }`, as a Vue slot is.
  // What it draws as text alone is what the thumb says (aria-valuetext), as
  // React's says a string or a number.
  "KozmosSlider.formatValue:render-prop":
    "React's formatValue(value) is Vue's formatValue scoped slot, given { value }: a Vue slot takes one props object, not arguments; text it draws is the thumb's aria-valuetext (slider.parity.spec.ts)",
  "KozmosRating.valueLabel:default":
    "React's default is the recipe's defaultRatingValueLabel, a function the contract cannot read as a literal; Vue's default is the same function, and rating.parity.spec.ts reads the read-only label",
  // React's ComboboxOption takes `trailing` as a ReactNode; Vue has no
  // ReactNode, so KozmosComboboxOption takes text, a number or a VNode,
  // what Vue draws at a row's end. Every other field is React's
  // (Listbox/types.ts), and listbox.parity.spec.ts draws trailing words in
  // both. The option is in what a choice emits too.
  "KozmosListbox.options:type":
    "Vue's KozmosComboboxOption is React's ComboboxOption but for `trailing`, text, a number or a VNode where React's is a ReactNode; listbox.parity.spec.ts draws trailing words in both",
  "KozmosListbox.update:modelValue:payload":
    "The option a choice emits is KozmosComboboxOption, React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type)",
  // Combobox's options are Listbox's (KozmosListbox.options:type), and
  // its filter is given them; its commands' icons are Vue components or
  // VNodes where React's are nodes. Its defaults are React's own: the
  // shared recipe's defaultFilterOption, and no commands.
  "KozmosCombobox.options:type":
    "Vue's KozmosComboboxOption is React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type); combobox.parity.spec.ts draws the options in both",
  "KozmosCombobox.update:modelValue:payload":
    "The option a choice emits is KozmosComboboxOption, React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type)",
  "KozmosCombobox.filterOption:type":
    "The filter is given KozmosComboboxOption, React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type)",
  "KozmosCombobox.popupActions:type":
    "Vue's KozmosComboboxPopupAction is React's ComboboxPopupAction but for its icon, a Vue component or a VNode where React's is a ReactNode; combobox.parity.spec.ts draws and runs the commands in both",
  "KozmosCombobox.filterOption:default":
    "React's default is the recipe's defaultFilterOption, a function the contract cannot read as a literal; Vue's default is the same function (recipes/combobox.ts), and combobox.parity.spec.ts filters by typing in both",
  "KozmosCombobox.popupActions:default":
    "React's default is NO_ACTIONS, an empty list the contract cannot read as a literal; Vue's default is an empty list too, and combobox.parity.spec.ts draws a combobox without commands in both",
  // MultiSelect's options are Listbox's (KozmosListbox.options:type), and
  // its filter is given them and its change emits them. Its defaults are
  // React's own: the shared recipe's filter and limit words.
  "KozmosMultiSelect.options:type":
    "Vue's KozmosComboboxOption is React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type); multi-select.parity.spec.ts draws the options in both",
  "KozmosMultiSelect.update:modelValue:payload":
    "The options a change emits are KozmosComboboxOption, React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type)",
  "KozmosMultiSelect.filterOption:type":
    "The filter is given KozmosComboboxOption, React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type)",
  "KozmosMultiSelect.filterOption:default":
    "React's default is the recipe's defaultFilterOption, a function the contract cannot read as a literal; Vue's default is the same function (recipes/combobox.ts), and multi-select.parity.spec.ts filters by typing in both",
  "KozmosMultiSelect.maxSelectedLabel:default":
    "React's default is the recipe's defaultMaxSelectedLabel, a function the contract cannot read as a literal; Vue's default is the same function (recipes/multi-select.ts), and multi-select.parity.spec.ts hears the limit said in both",
  // ChipInput's defaults are React's own, from the shared recipe.
  "KozmosChipInput.defaultValue:default":
    "React's default is NO_ENTRIES, an empty list the contract cannot read as a literal; Vue's default is an empty list too, and chip-input.parity.spec.ts draws a field without entries in both",
  "KozmosChipInput.removeLabel:default":
    "React's default is the recipe's chipInputDefaults.removeLabel, a function the contract cannot read as a literal; Vue's default is the same function (recipes/multi-select.ts), and chip-input.parity.spec.ts draws the removes' names in both",
  "KozmosChipInput.addedLabel:default":
    "React's default is the recipe's chipInputDefaults.addedLabel, a function the contract cannot read as a literal; Vue's default is the same function (recipes/multi-select.ts), and chip-input.parity.spec.ts hears what each says",
  "KozmosChipInput.removedLabel:default":
    "React's default is the recipe's chipInputDefaults.removedLabel, a function the contract cannot read as a literal; Vue's default is the same function (recipes/multi-select.ts), and chip-input.parity.spec.ts hears what each says",
  "KozmosChipInput.duplicateLabel:default":
    "React's default is the recipe's chipInputDefaults.duplicateLabel, a function the contract cannot read as a literal; Vue's default is the same function (recipes/multi-select.ts), and chip-input.parity.spec.ts hears what each says",
  // Wave V2's overlays. Drawer's `modal` defaults to `placement ===
  // "fixed"`, an expression: Vue's prop is unset by default and the root
  // reads it so (drawer.parity.spec.ts draws a fixed and an inline drawer
  // modal and not).
  "KozmosDrawer.modal:default":
    'React\'s default is the expression placement === "fixed", which the contract cannot read as a literal; Vue\'s `modal` is unset by default and the root makes it placement === "fixed", as drawer.parity.spec.ts draws',
  // React's virtualRef is a React RefObject; Vue has no React ref. Vue's
  // takes the same `{ current }` object, a Vue ref, or the rect itself.
  "KozmosPopoverAnchor.virtualRef:type":
    "React's RefObject<Measurable> is Vue's { current } object of the same rect, or a Vue ref of it, or the rect: popover.parity.spec.ts anchors to a rect and to an element through { current } in both",
  // Wave V3's overlays. Backdrop's target (GAP-189) is React's, with a
  // React RefObject among its items; Vue has no React ref, and lights what a
  // template ref names: a component's element, or a ref() of one.
  "KozmosBackdrop.target:type":
    "React's BackdropTarget, an element, a RefObject, a virtual element, a rect or a list, is Vue's with a component instance and a Vue ref beside React's { current } object, each read as the element it names each frame: backdrop.parity.spec.ts lights a template ref on KozmosButton, a list and a rect in both",
  // TourStep's target and anchor are Backdrop's target items, one at a time
  // (GAP-188, decision 198).
  "KozmosTourStep.target:type":
    "React's TourStepTarget, Backdrop's item with a RefObject, is Vue's KozmosBackdropTargetItem, with a component instance and a Vue ref beside React's { current } object: tour-step.parity.spec.ts lights a template ref on KozmosButton and a rect in both",
  "KozmosTourStep.anchor:type":
    "React's TourStepTarget, Backdrop's item with a RefObject, is Vue's KozmosBackdropTargetItem, with a component instance and a Vue ref beside React's { current } object, as `target` takes (decision 198)",
  // Hotspot's target is Backdrop's target item too (GAP-324).
  "KozmosHotspot.target:type":
    "React's HotspotTarget, Backdrop's item with a RefObject, is Vue's KozmosBackdropTargetItem, with a component instance and a Vue ref beside React's { current } object: hotspot.parity.spec.ts marks a template ref on KozmosButton and a rect in both",
  // SearchMatchList's words with what is typed or counted in them.
  "KozmosSearchMatchList.countLabel:default":
    "React's default is searchMatchesCountLabel, recipes/search-match-list.ts's, and Vue's is the same function: search-match-list.parity.spec.ts draws both with none given",
  "KozmosSearchMatchList.noMatchLabel:default":
    "React's default is searchMatchesNoneLabel, recipes/search-match-list.ts's, and Vue's is the same function: search-match-list.parity.spec.ts draws both with none given",
  // InactivityPrompt's words with the seconds in them.
  "KozmosInactivityPrompt.description:default":
    "React's default is inactivityDescription, recipes/inactivity-prompt.ts's, and Vue's is the same function: inactivity-prompt.parity.spec.ts draws both with none given",
  // OnScreenKeyboard's target is a ref to the field in React (decision 354).
  "KozmosOnScreenKeyboard.layouts:default":
    "React's default is `ENGLISH`, a list of ON_SCREEN_KEYBOARD_ENGLISH alone, and Vue's is the same list: on-screen-keyboard.parity.spec.ts draws both with no layouts given",
  "KozmosOnScreenKeyboard.target:type":
    "React's RefObject of an input or a textarea is, in Vue, the element, a component that draws one (KozmosSearchBar hands out no ref to its input), a Vue ref of either, or React's { current } object: on-screen-keyboard.parity.spec.ts types through a template ref on KozmosSearchBar and on a plain input",
  // Toast's swipe events carry Radix's SwipeEvent, whose originalEvent is
  // React's synthetic PointerEvent; Vue's carries the DOM's.
  "KozmosToast.onSwipeStart:payload":
    "React's SwipeEvent wraps a React.PointerEvent, which Vue has not: Vue's KozmosToastSwipeEvent is the same CustomEvent with the DOM's PointerEvent and the same delta; toast.parity.spec.ts swipes in both and hears each event",
  "KozmosToast.onSwipeMove:payload":
    "React's SwipeEvent wraps a React.PointerEvent, which Vue has not: Vue's KozmosToastSwipeEvent is the same CustomEvent with the DOM's PointerEvent and the same delta",
  "KozmosToast.onSwipeCancel:payload":
    "React's SwipeEvent wraps a React.PointerEvent, which Vue has not: Vue's KozmosToastSwipeEvent is the same CustomEvent with the DOM's PointerEvent and the same delta",
  "KozmosToast.onSwipeEnd:payload":
    "React's SwipeEvent wraps a React.PointerEvent, which Vue has not: Vue's KozmosToastSwipeEvent is the same CustomEvent with the DOM's PointerEvent and the same delta",
  "KozmosToastViewport.hotkey:default":
    "Radix's default ['F8'] is an array the contract cannot read as a literal; Vue's default is ['F8'] too, and toast.parity.spec.ts moves focus to the viewport with F8 in both",
  "KozmosToaster.style:type":
    "React's React.CSSProperties is Vue's CSSProperties: csstype's properties in both, Vue's with their hyphenated names and custom properties beside them; toast.parity.spec.ts moves the list with a logical offset in both",
  // ScrollArea's viewportProps are its viewport's attributes, React's
  // HTMLAttributes; Vue's are its own.
  "KozmosScrollArea.viewportProps:type":
    "React's React.HTMLAttributes<HTMLDivElement> is Vue's HTMLAttributes (with React's className beside Vue's class): the viewport's attributes in either framework's spelling; scroll-area.parity.spec.ts names the viewport and gives it a class and a style in both",
  // Tooltip's delays: Radix documents 700 and false, the provider's, which
  // a Tooltip takes when it sets none. Vue's are unset, so the provider's
  // reach it, as they reach React's.
  "KozmosTooltip.delayDuration:default":
    "Radix's 700 is the provider's default, which a Tooltip with none of its own takes: Vue's is unset, so a KozmosTooltipProvider's delay reaches it, as it reaches React's",
  "KozmosTooltip.disableHoverableContent:default":
    "Radix's false is the provider's default, which a Tooltip with none of its own takes: Vue's is unset, so a KozmosTooltipProvider's reaches it, as it reaches React's",
  // Wave V3's disclosure. Radix documents Accordion's orientation default
  // as `vertical`, unquoted in its JSDoc, which the contract cannot read
  // as a literal: Vue's default is the same "vertical", and
  // accordion.parity.spec.ts draws the root's data-orientation in both.
  "KozmosAccordion.orientation:default":
    'Radix documents `vertical`, unquoted, which the contract cannot read as a literal; Vue\'s default is the same "vertical" (accordion.parity.spec.ts draws data-orientation in both, unset and horizontal)',
  // Tabs' two, the same: Radix documents `horizontal` and `automatic`,
  // unquoted; Vue's defaults are the same strings, and tabs.parity.spec.ts
  // draws both, and the other of each, in both.
  "KozmosTabs.orientation:default":
    'Radix documents `horizontal`, unquoted, which the contract cannot read as a literal; Vue\'s default is the same "horizontal" (tabs.parity.spec.ts draws it and vertical in both)',
  "KozmosTabs.activationMode:default":
    'Radix documents `automatic`, unquoted, which the contract cannot read as a literal; Vue\'s default is the same "automatic" (tabs.parity.spec.ts: the arrows choose as they move, and with manual only Enter and Space do)',
  // KozmosAnchoredPopover (GAP-190) is Vue's own: React's Popover, a
  // PopoverAnchor on `anchor` and a PopoverContent in one part, as the
  // bridge's was. It takes the content's props and events, and beside them
  // the root's open state and what it sits beside.
  "KozmosAnchoredPopover.anchor:extra-prop":
    "What it sits beside: React's PopoverAnchor's virtualRef, given as an element, a component or a rect (popover.parity.spec.ts, AnchoredPopover.spec.ts)",
  "KozmosAnchoredPopover.open:extra-prop":
    "React's Popover's `open`, the root this one part draws round its content (v-model:open)",
  "KozmosAnchoredPopover.defaultOpen:extra-prop":
    "React's Popover's `defaultOpen`, the root this one part draws round its content",
  "KozmosAnchoredPopover.modal:extra-prop":
    "React's Popover's `modal`, the root this one part draws round its content",
  "KozmosAnchoredPopover.update:open:extra-event":
    "React's Popover's onOpenChange, the root this one part draws round its content (v-model:open)",
  // FileUpload's refusals default to React's own functions
  // (recipes/file-upload.ts, defaultTooManyFilesLabel and the rest), which
  // Vue's props default to as well: a function is no literal the contract
  // reads. file-upload.parity.spec.ts refuses a pick in both with each.
  "KozmosFileUpload.tooManyFilesLabel:default":
    "React's and Vue's default are the same function, the recipe's defaultTooManyFilesLabel; file-upload.parity.spec.ts refuses too many files in both and compares the words",
  "KozmosFileUpload.tooLargeLabel:default":
    "React's and Vue's default are the same function, the recipe's defaultTooLargeLabel; file-upload.parity.spec.ts refuses a file over max-size in both and compares the words",
  "KozmosFileUpload.notImageLabel:default":
    "React's and Vue's default are the same function, the recipe's defaultNotImageLabel; file-upload.parity.spec.ts refuses a file that is not an image in both and compares the words",
  "KozmosFileUpload.maxSizeLabel:default":
    "React's and Vue's default are the same function, the recipe's defaultMaxSizeLabel (GAP-307); file-upload.parity.spec.ts draws the hint in both and compares the words",
  // React's value with onFilesChange is a controlled pair (PORTING.md §4),
  // though its callback is not named onValueChange, so the contract reads a
  // value and an event. Vue's v-model:value is that pair: update:value is
  // emitted with onFilesChange's files, just before filesChange, which
  // stays for React's callback (the bridge's v-model becomes v-model:value).
  "KozmosFileUpload.update:value:extra-event":
    "v-model:value is React's value with onFilesChange, a controlled pair whose callback the contract cannot read as one: update:value carries onFilesChange's files at the same moment as filesChange, which stays; file-upload.parity.spec.ts holds v-model:value to what onFilesChange hears",
  // React's inputRef is a React ref; Vue has no React ref. Vue's takes a
  // function, as React's callback ref, React's { current } object, or a
  // Vue ref, each handed the hidden input.
  "KozmosFileUpload.inputRef:type":
    "React's Ref<HTMLInputElement> is Vue's function or { current } object of the same input, or a Vue ref of it: file-upload.parity.spec.ts hands the input to each in both",
  // Wave V4's data parts. Table's selectionAnnouncement defaults to the
  // recipe's English words (recipes/table.ts), the function React's
  // parameter list names.
  "KozmosTable.selectionAnnouncement:default":
    "React's default is defaultSelectionAnnouncement, the recipe's defaultTableSelectionAnnouncement, a function the contract cannot read as a literal; Vue's default is the same function, and table.parity.spec.ts hears the status say each count in both",
  // React's TreeItem takes `name` and its slots (icon, count, meta,
  // actions) as ReactNodes, or functions of the row's context returning
  // them; Vue has no ReactNode, so Vue's KozmosTreeItem takes text, a
  // number or a VNode, or a function returning one (Tree/types.ts). Every
  // other field is React's to the letter, and tree.parity.spec.ts draws
  // every React story's data in both.
  "KozmosTree.data:type":
    "Vue's KozmosTreeItem is React's TreeItem but for its name and slots, text, a number or a VNode (or a function of the row's context returning one) where React's are ReactNodes; tree.parity.spec.ts draws every story's data in both",
  "KozmosTreeSelect.data:type":
    "KozmosTree's data (GAP-322), whose name and slots are Vue's nodes where React's TreeItem's are ReactNodes; tree-select.parity.spec.ts draws one tree in both",
  "KozmosTreeSelect.update:modelValue:payload":
    "The id, the same in both, and the KozmosTreeItem chosen, React's TreeItem with Vue's nodes; tree-select.parity.spec.ts hears the same item chosen in both",
  "KozmosTree.onSelectionChange:payload":
    "Vue's selectionChange is given the KozmosTreeItem chosen, React's TreeItem with Vue's nodes; tree.parity.spec.ts hears the same item chosen in both",
  "KozmosTree.onItemContextMenu:payload":
    "Vue's itemContextMenu is given the KozmosTreeItem and the native MouseEvent where React's is given its TreeItem and React's synthetic MouseEvent; tree.parity.spec.ts opens the menu on a row in both",
  // React's renderIcon, renderMeta and renderActions are render props of
  // the row's context; Vue's are the scoped slots render-icon, render-meta
  // and render-actions, given that context (KozmosTreeItemRenderContext,
  // React's TreeItemRenderContext) as the slot's props.
  "KozmosTree.renderIcon:render-prop":
    "React's renderIcon(context) is Vue's render-icon scoped slot, given the row's KozmosTreeItemRenderContext as its props; a slot that draws nothing is React's null, and tree.parity.spec.ts draws it in both",
  "KozmosTree.renderMeta:render-prop":
    "React's renderMeta(context) is Vue's render-meta scoped slot, given the row's KozmosTreeItemRenderContext as its props; a slot that draws nothing is React's null, and tree.parity.spec.ts draws it in both",
  "KozmosTree.renderActions:render-prop":
    "React's renderActions(context) is Vue's render-actions scoped slot, given the row's KozmosTreeItemRenderContext as its props; a slot that draws nothing is React's null, and tree.parity.spec.ts draws it in both",
  // React's scrollerRef is a React ref; Vue's takes a Vue ref or a
  // function, which is set to the same scroller element.
  "KozmosTree.scrollerRef:type":
    "React's scrollerRef is a React ref (an object or a callback); Vue's is a Vue Ref or a function, set to the same scroller element, as tree.parity.spec.ts reads it in both",
  "KozmosTreeItemRow.onDisclosureClick:payload":
    "Vue's disclosureClick is given the native MouseEvent where React's onDisclosureClick is given React's synthetic MouseEvent; tree.parity.spec.ts presses the disclosure in both",
  "KozmosTreeParentItemRow.onDisclosureClick:payload":
    "Vue's disclosureClick is given the native MouseEvent where React's onDisclosureClick is given React's synthetic MouseEvent; tree.parity.spec.ts presses the disclosure in both",
  "KozmosTreeChildItemRow.onDisclosureClick:payload":
    "Vue's disclosureClick is given the native MouseEvent where React's onDisclosureClick is given React's synthetic MouseEvent; tree.parity.spec.ts presses the (empty) disclosure in both",
  // React's expandedIds with onExpandedChange and selectedId with
  // onSelectionChange are controlled pairs (PORTING.md §4), though their
  // callbacks are not named on…Change after the prop, so the contract reads
  // a value and an event. Vue's v-model:expanded-ids and v-model:selected-id
  // are those pairs, as the bridge named them: each update is emitted at the
  // same moment, just before the React-named event, which stays.
  "KozmosTree.update:expandedIds:extra-event":
    "v-model:expanded-ids is React's expandedIds with onExpandedChange, a controlled pair whose callback the contract cannot read as one: update:expandedIds carries onExpandedChange's ids at the same moment as expandedChange, which stays; tree.parity.spec.ts holds v-model:expanded-ids to what onExpandedChange hears",
  "KozmosTree.update:selectedId:extra-event":
    "v-model:selected-id is React's selectedId with onSelectionChange, a controlled pair whose callback passes the row: update:selectedId carries that row's id at the same moment as selectionChange, which stays with the row; tree.parity.spec.ts holds v-model:selected-id to what onSelectionChange hears",
  // ColorPicker's presets default to React's own list
  // (recipes/color-picker.ts, COLOR_PICKER_DEFAULT_PRESETS), which Vue's
  // prop defaults to as well: a named constant is no literal the contract
  // reads. color-picker.parity.spec.ts draws the open panel's presets in both.
  "KozmosColorPicker.presets:default":
    "React's and Vue's default are the same list, the recipe's COLOR_PICKER_DEFAULT_PRESETS; color-picker.parity.spec.ts draws the open panel's 24 presets in both",
  // React's onChange is given React's synthetic ChangeEvent; Vue's change
  // the browser's own input or change event, from the same hex field.
  "KozmosColorPicker.onChange:payload":
    "Vue's change is given the native input event of the hex field where React's onChange is given React's synthetic ChangeEvent of it; color-picker.parity.spec.ts types in both and hears the same field, once a keystroke, and never the panel's controls",
  // ImageCropper's statusLabel defaults to React's own function
  // (recipes/image-cropper.ts, defaultImageCropperStatus).
  "KozmosImageCropper.statusLabel:default":
    "React's and Vue's default are the same function, the recipe's defaultImageCropperStatus; image-cropper.parity.spec.ts moves the frame in both and compares what the live region says",
  // React's value with onCrop is a controlled pair (PORTING.md §4), though
  // its callback is not named onValueChange, so the contract reads a value
  // and an event. Vue's v-model:value is that pair, as FileUpload's is:
  // update:value is emitted with onCrop's frame just before crop, which
  // stays for React's callback (the bridge's v-model becomes v-model:value).
  "KozmosImageCropper.update:value:extra-event":
    "v-model:value is React's value with onCrop, a controlled pair whose callback the contract cannot read as one: update:value carries onCrop's frame at the same moment as crop, which stays; image-cropper.parity.spec.ts holds v-model:value to what onCrop hears",
  // The icons a result's host actions draw, by name, as Icon's glyph is
  // (KozmosIcon.icon:type): React's card, group and list take
  // `@kozmos-ds/icons`' React components, Vue's the same glyphs from
  // `@kozmos-ds/icons/vue`, which draw the same <svg>.
  "KozmosPOIResultCard.hostActionIcons:type":
    "Vue's hostActionIcons map names to @kozmos-ds/icons/vue's Vue components, where React's map them to the React entry's; the same <svg> is drawn (poi-result-card.parity.spec.ts, HostActions)",
  "KozmosPOIResultGroup.hostActionIcons:type":
    "Vue's hostActionIcons map names to @kozmos-ds/icons/vue's Vue components, where React's map them to the React entry's, passed to every member as KozmosPOIResultCard's; poi-result-group.parity.spec.ts draws a member's host action in both",
  "KozmosPOIResultList.hostActionIcons:type":
    "Vue's hostActionIcons map names to @kozmos-ds/icons/vue's Vue components, where React's map them to the React entry's, passed to every card and group as KozmosPOIResultCard's; poi-result-list.parity.spec.ts draws a result's host action in both",
  // POIResultGroup's control defaults to React's own words
  // (recipes/poi-result-group.ts, defaultPOIResultGroupShowMoreLabel),
  // which Vue's prop defaults to as well, as FileUpload's refusals do.
  "KozmosPOIResultGroup.showMoreLabel:default":
    "React's and Vue's default are the same function, the recipe's defaultPOIResultGroupShowMoreLabel; poi-result-group.parity.spec.ts draws the collapsed control in both and compares its words",
  // React's gallery defaults `controlsLabel` in its parameter list to an
  // expression of `label`, as Sidebar's `variant` is of `collapsed`. Vue's
  // is unset and resolved the same way, `${label} controls`.
  "KozmosPOIMediaGallery.controlsLabel:default":
    "React's default is `${label} controls`, an expression the contract cannot read as a literal; Vue's is unset and resolved by the same words from label (poi-media-gallery.parity.spec.ts names the buttons' group in both)",
  // Vue SDK S2, the map's controls and overlays. POICard's onClick is
  // given React's synthetic MouseEvent, Vue's click the browser's own, as
  // TreeItemRow's disclosureClick is.
  "KozmosPOICard.onClick:payload":
    "Vue's click is given the native MouseEvent where React's onClick is given React's synthetic MouseEvent; poi-card.parity.spec.ts presses the card in both and hears the selection after poi_selected, and an action's press never",
  // React's imageAlt defaults to the card's own title, another prop, which
  // the contract reads as source text: Vue's alt falls back to the same title.
  "KozmosPOICard.imageAlt:default":
    "React's default is the card's `title`, another prop the contract cannot read as a literal; Vue's image alt falls back to the same title, and poi-card.parity.spec.ts draws WithHeroImage's (alt = its title) and an image with its own alt in both",
  // React's locationIcons takes a ReactNode for each state; Vue has no
  // ReactNode, so each is a Vue component or a VNode (KozmosLocationIcon),
  // as Tree's data takes Vue's nodes where React's takes ReactNodes.
  "KozmosMapControlsGroup.locationIcons:type":
    "Vue's locationIcons is React's record of a mark for each location state, but each mark is a Vue component or a VNode (KozmosLocationIcon) where React's is a ReactNode; map-controls-group.parity.spec.ts draws a product's own heading mark, given as each, in both",
  // FloorSelector's resultCountLabel defaults to React's own function
  // (recipes/floor-selector.ts, defaultFloorResultCountLabel), as
  // FileUpload's refusals do.
  "KozmosFloorSelector.resultCountLabel:default":
    "React's and Vue's default are the same function, the recipe's defaultFloorResultCountLabel; floor-selector.parity.spec.ts draws the list with result counts in both and compares the names each row is given",
  // React's selectedFloor with onFloorSelect is a controlled pair (PORTING.md
  // §4), though its callback is not named onSelectedFloorChange, so the
  // contract reads a value and an event. Vue's v-model:selected-floor is that
  // pair, as FileUpload's v-model:value is: update:selectedFloor is emitted
  // with onFloorSelect's floor just before floorSelect, which stays (the
  // bridge's plain v-model becomes v-model:selected-floor).
  "KozmosFloorSelector.update:selectedFloor:extra-event":
    "v-model:selected-floor is React's selectedFloor with onFloorSelect, a controlled pair whose callback the contract cannot read as one: update:selectedFloor carries onFloorSelect's floor at the same moment as floorSelect, which stays; floor-selector.parity.spec.ts holds v-model:selected-floor to what onFloorSelect hears",
  // Vue SDK S3, search and browse. CategoryField's countLabel defaults to
  // React's own function (recipes/category-field.ts,
  // defaultCategoryFieldCountLabel), as FloorSelector's resultCountLabel does.
  "KozmosCategoryField.countLabel:default":
    "React's and Vue's default are the same function, the recipe's defaultCategoryFieldCountLabel; category-field.parity.spec.ts draws a count of none, one and two in both and compares the field's name",
  // React's renderIcon(category) is a render prop; Vue's is the scoped slot
  // render-icon, given one props object, `{ category }`, as Grid's
  // render-item is given `{ index }`.
  "KozmosBrowseCategoriesPanel.renderIcon:render-prop":
    "React's renderIcon(category) is Vue's render-icon scoped slot, given `{ category }`; a slot that draws nothing is React's null, and browse-categories-panel.parity.spec.ts draws every story's icons in both",
  // Vue SDK S9, the map shell. React names collisionInsets' callback
  // onCollisionInsetsChange, as a controlled pair is named, but it is none:
  // the prop is the least the camera is padded by, and the callback tells the
  // padding measured from everything on the map. A v-model would feed the
  // measurement back as the least, which could then only ever grow.
  "KozmosAdaptiveMapShell.update:collisionInsets:event":
    "collisionInsets is the app's minimum and onCollisionInsetsChange reports what the shell measured, so there is no v-model:collisionInsets: fed back, the padding could only grow. The bridge's VModel.spec.ts excused the same pair",
  "KozmosAdaptiveMapShell.collisionInsetsChange:duplicate-event":
    "collisionInsetsChange is React's onCollisionInsetsChange, a measurement and never collisionInsets' next value; adaptive-map-shell.parity.spec.ts hears it in both, in the same order with the same insets",
  // Vue SDK S5, place detail and map information. The icons a place uses, by
  // name (decision 290), as a result card's hostActionIcons are.
  "KozmosPOIDetailPanel.icons:type":
    "Vue's icons map names to @kozmos-ds/icons/vue's Vue components, where React's map them to the React entry's; the same <svg> is drawn (poidetail-panel.parity.spec.ts draws host actions, services, group items and tags with them in both)",
  // The photos' words, one made of the place's name and one a function: neither
  // is a literal the contract can compare.
  "KozmosPOIDetailPanel.mediaLabel:default":
    "React's default is `<name> photos`, from the poi, another prop; Vue's is unset and made of the poi's name as it draws (poidetail-panel.parity.spec.ts names the gallery in both)",
  "KozmosPOIDetailPanel.mediaPositionLabel:default":
    "each default is a function of its own, `Image 1 of 2`; poidetail-panel.parity.spec.ts draws a gallery's position in both",
  // MapInfoPanel hands its close button to a React ref; Vue has none, so it
  // takes a function, a Vue ref or a `{ current }` object, as FileUpload's
  // inputRef does.
  "KozmosMapInfoPanel.closeButtonRef:type":
    "React's closeButtonRef is a React ref; Vue's takes a function, a Vue ref or React's `{ current }` object (KozmosMapInfoCloseButtonRef), and map-info-panel.parity.spec.ts presses the button each was handed",
  // Vue SDK S6, routing. React's originValue with onOriginChange, and
  // destinationValue with onDestinationChange, are controlled pairs whose
  // callbacks are not named after their props, so the contract reads a value
  // and an event. Vue's v-model:origin-value and v-model:destination-value
  // are those pairs (the bridge's names): each update is emitted with the
  // callback's text just before the React-named event, which stays.
  "KozmosWayfindingInputRow.update:originValue:extra-event":
    "v-model:origin-value is React's originValue with onOriginChange, a controlled pair whose callback the contract cannot read as one: update:originValue carries onOriginChange's text at the same moment as originChange, which stays; wayfinding-card.parity.spec.ts holds v-model:origin-value to what onOriginChange hears",
  "KozmosWayfindingInputRow.update:destinationValue:extra-event":
    "v-model:destination-value is React's destinationValue with onDestinationChange, a controlled pair whose callback the contract cannot read as one: update:destinationValue carries onDestinationChange's text at the same moment as destinationChange, which stays; wayfinding-card.parity.spec.ts holds v-model:destination-value to what onDestinationChange hears",
  // A place is a Combobox option (KozmosListbox.options:type), as given, as
  // resolved, as the blue dot's, and as chosen.
  "KozmosRoutingInputGroup.options:type":
    "Vue's KozmosComboboxOption is React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type); route-points.parity.spec.ts draws the places offered in both",
  "KozmosRoutingInputGroup.onSelectPlace:payload":
    "Vue's KozmosComboboxOption is React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type); route-points.parity.spec.ts chooses a place by a key and by a press in both, and compares what each was given",
  "KozmosRouteLocationField.location:type":
    "Vue's KozmosComboboxOption is React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type); route-location-field.parity.spec.ts draws a resolved place in both",
  "KozmosRouteLocationField.options:type":
    "Vue's KozmosComboboxOption is React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type); route-location-field.parity.spec.ts draws and chooses the options in both",
  "KozmosRouteLocationField.currentPosition:type":
    "Vue's KozmosComboboxOption is React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type); route-location-field.parity.spec.ts offers and chooses the blue dot's place in both",
  "KozmosRouteLocationField.onSelect:payload":
    "The place a choice emits is KozmosComboboxOption, React's ComboboxOption but for `trailing`'s node (KozmosListbox.options:type)",
  // AIInputBar hands its field to a React ref, as FileUpload hands its input
  // (KozmosFileUpload.inputRef:type).
  "KozmosAIInputBar.inputRef:type":
    "React's inputRef is a React ref; Vue's takes a function, a Vue ref or React's `{ current }` object (KozmosAIInputBarInputRef), and aiinput-bar.parity.spec.ts focuses the field each was handed",
  // Vue SDK S7, guidance. DirectionIcon is a plain function of `type` and
  // `className`, not React's DOM attributes, so the contract reads the class
  // as a prop of its own; in Vue it is the `class` every part takes.
  "KozmosDirectionIcon.className:prop":
    "React's className is Vue's class, which lands on the <svg>; direction-step.parity.spec.ts draws a class on it in both",
  // Two names made of the words beside them, neither a literal the contract
  // can compare.
  "KozmosItinerary.editOriginLabel:default":
    "React's default is `<changeLabel> <originLabel>`, two other props; Vue's is unset and made of the same two as it draws (itinerary.parity.spec.ts names both actions in both, translated words among them)",
  "KozmosItinerary.editDestinationLabel:default":
    "React's default is `<changeLabel> <destinationLabel>`, two other props; Vue's is unset and made of the same two as it draws (itinerary.parity.spec.ts names both actions in both, translated words among them)",
  // React's RouteSummary draws its navigation layout with a part of its own,
  // RouteSummaryNavigation, whose parameter list defaults endLabel to "End"
  // and closeLabel to "Close directions"; the contract reads RouteSummary's alone.
  "KozmosRouteSummary.endLabel:default":
    "React's default is \"End\" too, in RouteSummaryNavigation's parameter list, which RouteSummary draws and the contract does not read; route-summary.parity.spec.ts draws End without a label in both",
  "KozmosRouteSummary.closeLabel:default":
    'React\'s default is "Close directions" too, in the same list; route-summary.parity.spec.ts draws the close without a label in both',
  // Vue Dashboard D1. The editors' first values are objects, and four of their
  // labels are functions: none is a literal the contract can compare.
  "KozmosRatingEditor.defaultValue:default":
    "each default is an empty rating out of 5, an object the contract cannot read as a literal; rating-editor.parity.spec.ts edits an editor given none in both and compares what each reports",
  "KozmosKeyValueList.createId:default":
    "React's and Vue's default are the same function, the recipe's newId; key-value-list.parity.spec.ts adds two rows with no createId in both and reads an id of its own on each",
  "KozmosKeyValueList.rowLabel:default":
    "each default is a function of its own, `Field 1`; key-value-list.parity.spec.ts reads every row's name in both",
  "KozmosKeyValueList.removeLabel:default":
    "each default is a function of its own, `Remove Field 1`; key-value-list.parity.spec.ts reads every delete button's name in both",
  "KozmosOpeningHoursEditor.defaultValue:default":
    "React's and Vue's default are the same week, the recipe's DEFAULT_OPENING_HOURS, exported from both entries; opening-hours-editor.parity.spec.ts draws an editor given none in both",
  "KozmosOpeningHoursEditor.timeLabel:default":
    "each default is a function of its own, `Monday opening time`; opening-hours-editor.parity.spec.ts reads both edges' names in both",
  "KozmosOpeningHoursEditor.chooseTimeLabel:default":
    "each default is a function of its own, `Choose Monday opening time`; opening-hours-editor.parity.spec.ts opens a list by that name in both",
  // Vue Dashboard D2. The toolbar's items hold their icons, as a place's do.
  "KozmosMapEditToolbar.items:type":
    "an item's icon is one of @kozmos-ds/icons/vue's Vue components, where React's is the React entry's; types.check.ts holds the rest of an item to the shared recipe, and map-edit-toolbar.parity.spec.ts draws the same <svg> in both, in the row and in More",
  "KozmosImageField.accept:default":
    "React's default is a constant of its own, `image/jpeg,image/png`; image-field.parity.spec.ts reads the picker's accept in both, and has a PDF refused by it",
};
