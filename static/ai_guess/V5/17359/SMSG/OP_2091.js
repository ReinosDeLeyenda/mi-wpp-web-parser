window.WPP_AI_GUESS.register("V5", "17359", "SMSG", "OP_2091", {
  opcode: "OP_2091",
  guessedName: "SMSG_UNKNOWN_2091",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Int1C", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Float10", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Float14", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Float18", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    return {
      title: "SMSG_UNKNOWN_2091 [2091 / 0x082B] (V5 / Build 17359 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
