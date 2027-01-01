window.WPP_AI_GUESS.register("V5", "16981", "SMSG", "OP_896", {
  opcode: "OP_896",
  guessedName: "SMSG_PET_NAME_INVALID",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Result", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_PET_NAME_INVALID [896 / 0x0380] (V5 / Build 16981 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
