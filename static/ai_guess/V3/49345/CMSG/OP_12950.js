window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_12950", {
  opcode: "OP_12950",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = bytes[0] === 0x00 ? readPackedGuid128(bytes, 1) : readPackedGuid128(bytes, 0);
    const fields = g ? [["Target GUID", g.formatted]] : [["Primary Value (Uint32)", `${bytes.length >= 4 ? readU32(bytes, 0) : 0}`]];
    fields.push(["Payload Size", `${bytes.length} bytes`]);
    return { title: "CMSG_UNIT_TARGET_UPDATE [12950 / 0x3296] (V3 / Build 49345)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});
