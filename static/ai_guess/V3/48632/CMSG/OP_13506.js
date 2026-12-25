window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13506", {
  opcode: "OP_13506",
  guessedName: "CMSG_USE_ITEM",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const hex = Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
    return {
      title: "CMSG_USE_ITEM [13506 / 0x34C2] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Item Packed GUID + Flags", hex]]
    };
  }
});