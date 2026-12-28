import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it,vi} from "vitest";
import {ThemeSwitcher} from "@/components/shared/theme-switcher";

const state=vi.hoisted(()=>({resolvedTheme:null as "light"|"dark"|null,setTheme:vi.fn()}));
vi.mock("next-intl",()=>({useTranslations:()=> (key:string)=>key}));
vi.mock("@/components/providers/theme-provider",()=>({useThemePreference:()=>state}));

describe("icon-only theme switcher",()=>{
  it("keeps one accessible non-submit button before hydration",()=>{
    state.resolvedTheme=null;
    const html=renderToStaticMarkup(createElement(ThemeSwitcher));
    expect(html).toContain('type="button"');
    expect(html).toContain("disabled");
    expect(html).not.toContain("<select");
    expect(html).not.toContain("<label");
    expect(html).toContain('class="theme-sun"');
    expect(html).toContain('class="theme-moon"');
  });
  it.each([["light","switchToDark","dark"],["dark","switchToLight","light"]] as const)("offers the opposite theme when %s", (current,label,next)=>{
    state.resolvedTheme=current;
    state.setTheme.mockClear();
    const button=ThemeSwitcher();
    const html=renderToStaticMarkup(button);
    expect(html).toContain('aria-label="'+label+'"');
    expect(html).not.toContain("disabled");
    (button.props as {onClick:()=>void}).onClick();
    expect(state.setTheme).toHaveBeenCalledWith(next);
  });
});
