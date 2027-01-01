window.WPP_AI_GUESS.register("V5", "17898", "CMSG", "OP_1194", {
  opcode: "OP_1194",
  guessedName: "CMSG_SET_SPECIALIZATION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Spec Group Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_SET_SPECIALIZATION [1194 / 0x04AA] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
