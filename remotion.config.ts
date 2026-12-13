import { Config } from "@remotion/cli/config";

// Gambar berupa foto: JPEG lebih cepat dirender daripada PNG.
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
