window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_65727", {
  opcode: "OP_65727",
  guessedName: "CMSG_SET_AMMO",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["ItemId", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_SET_AMMO [65727 / 0x100BF] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
