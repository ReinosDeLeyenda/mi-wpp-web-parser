window.WPP_AI_GUESS.register("V3", "47720", "SMSG", "OP_11730", {
  opcode: "OP_11730",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const v1 = bytes.length >= 4 ? readU32(bytes, 0) : 0;
    const v2 = bytes.length >= 8 ? readU32(bytes, 4) : null;
    const fields = [["First Uint32 / ID", `${v1} (0x${v1.toString(16).toUpperCase().padStart(8, "0")})`]];
    if (v2 !== null) fields.push(["Second Uint32 / Timestamp", `${v2} (0x${v2.toString(16).toUpperCase().padStart(8, "0")})`]);
    return { title: "SMSG_MOVE_SPLINE_DONE [11730 / 0x2DD2] (V3 / Build 47720)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});