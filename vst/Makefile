#!/usr/bin/make -f
NAME = Drizzle
DPF ?= dpf
DPF_PATH = $(DPF)
FILES_DSP = src/Plugin.cpp src/data.c $(wildcard src/core/*.c)
FILES_UI = src/UI.cpp src/manual.cpp src/quickjs/quickjs.c src/quickjs/libregexp.c src/quickjs/libunicode.c src/quickjs/dtoa.c
DPF_BUILD_DIR = build
DPF_TARGET_DIR = bin
include $(DPF)/Makefile.plugins.mk
BUILD_C_FLAGS += -D_GNU_SOURCE -fno-fast-math -fno-math-errno -w
BUILD_CXX_FLAGS += -Isrc -std=gnu++17 -fno-fast-math -Wno-misleading-indentation -fno-math-errno
LINK_FLAGS += -fno-fast-math
all: vst3
