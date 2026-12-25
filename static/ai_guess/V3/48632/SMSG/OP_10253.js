window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10253", {
  opcode: "OP_10253", guessedName: "SMSG_BATTLENET_NOTIFICATION",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const hdr0 = bytes.length >= 4 ? readU32(bytes, 0) : 0;
    const strings = (new TextDecoder("latin1").decode(bytes).match(/[A-Za-z0-9_#\-.:/]{4,40}/g) || []).slice(0, 12).join(", ");
    return {
      title: "SMSG_BATTLENET_NOTIFICATION [10253] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Header Uint32", `0x${hdr0.toString(16).toUpperCase()} (${hdr0})`], ["Protobuf Strings", strings || "Binary payload"]]
    };
  }
});