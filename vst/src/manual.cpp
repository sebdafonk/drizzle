// The manual and the web links, opened by the system. In a file of its own because of windows.h. GPL-3.0-only.
#include "manual.hpp"
#include <string>
#include <cstdio>
#include <cstdlib>
#ifdef _WIN32
#define NOMINMAX
#include <windows.h>
#include <shellapi.h>
static bool french() { return PRIMARYLANGID(GetUserDefaultUILanguage()) == LANG_FRENCH; }
static bool run(const std::string& s) { return (INT_PTR)ShellExecuteA(nullptr, "open", s.c_str(), nullptr, nullptr, SW_SHOWNORMAL) > 32; }
static const char* const SEP = "\\";
#else
#include <unistd.h>
#include <sys/wait.h>
static bool french() { const char* l = getenv("LANG"); return l && l[0] == 'f' && l[1] == 'r'; }
static bool run(const std::string& s) { const pid_t p = fork(); if (p == 0) { if (fork() == 0) { execlp("xdg-open", "xdg-open", s.c_str(), (char*)nullptr); _exit(1); } _exit(0); } if (p > 0) waitpid(p, nullptr, 0); return p > 0; }
static const char* const SEP = "/";
#endif
void openWeb(const char* url) { run(url); }
void openManual(const char* bundle) {
    const std::string name = french() ? "Drizzle-Manuel.pdf" : "Drizzle-Manual.pdf";
    if (bundle && *bundle) { const std::string f = std::string(bundle) + SEP + "Contents" + SEP + "Resources" + SEP + name; if (FILE* q = fopen(f.c_str(), "rb")) { fclose(q); if (run(f)) return; } }
    run("https://sebdafonk.github.io/drizzle/manual/" + name);
}
