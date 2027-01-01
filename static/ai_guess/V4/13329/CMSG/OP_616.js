window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_616", {
  opcode: "OP_616",
  guessedName: "CMSG_SET_AMMO",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["ItemId", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_SET_AMMO [616 / 0x0268] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
