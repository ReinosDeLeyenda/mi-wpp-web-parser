window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_19749", {
  opcode: "OP_19749",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_BINDPOINTUPDATE [19749 / 0x4D25] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Bind Position (X, Y, Z)", `${readF32(bytes, 0).toFixed(3)}, ${readF32(bytes, 4).toFixed(3)}, ${readF32(bytes, 8).toFixed(3)}`],
        ["Map ID", `${readU32(bytes, 12)}`],
        ["Area ID", `${readU32(bytes, 16)}`]
      ]
    };
  }
});