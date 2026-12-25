window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_13805", {
  opcode: "OP_13805",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    if (bytes.length < 8) return null;
    return {
      title: "CMSG_WARDEN_DATA [13805 / 0x35ED] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Packet Type", `${readU32(bytes, 0)}`], ["Encrypted Payload Length", `${readU32(bytes, 4)} bytes`]]
    };
  }
});
