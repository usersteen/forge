import useForgeStore from "../store/useForgeStore";
import ShowcaseTerminal from "./ShowcaseTerminal";
import ShowcaseDesignPreview from "./ShowcaseDesignPreview";
import Terminal from "./Terminal";
import PreviewTab from "./PreviewTab";
import EmptyGroupPicker from "./EmptyGroupPicker";

export default function TerminalArea() {
  const groups = useForgeStore((s) => s.groups);
  const activeGroupId = useForgeStore((s) => s.activeGroupId);
  const showcaseActive = useForgeStore((s) => s.showcaseActive);
  const welcomeModalVisible = useForgeStore((s) => s.welcomeModalVisible);

  const activeGroup = groups.find((g) => g.id === activeGroupId);
  const activeTabId = activeGroup?.activeTabId;
  const showPicker = activeGroup && activeGroup.tabs.length === 0;

  // Sort by stable ID so DnD reordering never moves DOM nodes (which kills xterm WebGL)
  const allTabs = groups
    .flatMap((group) => group.tabs.map((tab) => ({ tab, groupId: group.id })))
    .sort((a, b) => a.tab.id.localeCompare(b.tab.id));

  return (
    <div className="terminal-area" data-tour="terminal-area">
      {showPicker && !welcomeModalVisible && (
        <EmptyGroupPicker
          groupId={activeGroupId}
          rootPath={activeGroup.rootPath}
          serverCommandOverride={activeGroup.serverCommandOverride}
        />
      )}
      {allTabs.map(({ tab, groupId }) => {
        const isActive = groupId === activeGroupId && tab.id === activeTabId;
        return (
          <div
            key={tab.id}
            className="terminal-wrapper"
            style={{
              visibility: isActive ? "visible" : "hidden",
              zIndex: isActive ? 1 : 0,
            }}
          >
            {showcaseActive && tab.type === "preview" ? (
              <ShowcaseDesignPreview tabId={tab.id} isActive={isActive} />
            ) : showcaseActive ? (
              <ShowcaseTerminal tabId={tab.id} isActive={isActive} />
            ) : tab.type === "preview" ? (
              <PreviewTab tabId={tab.id} isActive={isActive} initialUrl={tab.url} />
            ) : (
              <Terminal
                tabId={tab.id}
                isActive={isActive}
                cwd={tab.cwd}
                provider={tab.provider}
                launchCommand={tab.launchCommand}
                initialPromptPath={tab.initialPromptPath}
                initialPrompt={tab.initialPrompt}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
