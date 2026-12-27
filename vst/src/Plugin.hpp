#pragma once
#include "DistrhoPlugin.hpp"
#include "params.hpp"
#include "engine.hpp"
START_NAMESPACE_DISTRHO
class DrizzlePlugin : public Plugin {
public:
    DrizzlePlugin(); Engine e; static float def(int i);
    static constexpr int VER[3] = { 0, 5, 2 }; // told to the host and written under the name in the window
protected:
    const char* getLabel() const override { return "Drizzle"; }
    const char* getDescription() const override { return "Pocket synth with eight engines and seven effects"; }
    const char* getMaker() const override { return "DAFONK"; }
    const char* getHomePage() const override { return "https://sebdafonk.github.io/drizzle/"; }
    const char* getLicense() const override { return "GPL-3.0-only"; }
    uint32_t getVersion() const override { return d_version(VER[0], VER[1], VER[2]); }
    void initParameter(uint32_t i, Parameter& p) override;
    float getParameterValue(uint32_t i) const override { return i < P_COUNT ? val[i].load() : 0; }
    void setParameterValue(uint32_t i, float v) override;
    void activate() override { flush(); e.silence(); }
    void sampleRateChanged(double sr) override { e.rate(sr); }
    void run(const float**, float** out, uint32_t frames, const MidiEvent* ev, uint32_t n) override;
private:
    std::atomic<float> val[P_COUNT]; std::atomic<bool> dirty[P_COUNT] = {}, any { false };
    void apply(int i); void flush();
};
END_NAMESPACE_DISTRHO
