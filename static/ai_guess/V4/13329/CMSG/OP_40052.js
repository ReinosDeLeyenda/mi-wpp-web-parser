window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_40052", {
  opcode: "OP_40052",
  guessedName: "CMSG_GROUP_ACCEPT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_GROUP_ACCEPT [40052 / 0x9C74] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
