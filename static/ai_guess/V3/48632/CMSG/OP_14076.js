window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14076", {
  opcode: "OP_14076", guessedName: "CMSG_BATTLENET_REQUEST",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const hdr0 = bytes.length >= 4 ? readU32(bytes, 0) : 0;
    const strings = (new TextDecoder("latin1").decode(bytes).match(/[A-Za-z0-9_#\-.:/]{4,40}/g) || []).slice(0, 12).join(", ");
    return {
      title: "CMSG_BATTLENET_REQUEST [14076] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Header Uint32", `0x${hdr0.toString(16).toUpperCase()} (${hdr0})`], ["Protobuf Strings", strings || "Binary payload"]]
    };
  }
});