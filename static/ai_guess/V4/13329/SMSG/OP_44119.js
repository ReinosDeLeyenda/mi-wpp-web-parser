window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_44119", {
  opcode: "OP_44119",
  guessedName: "SMSG_INSTANCE_SAVE_CREATED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_INSTANCE_SAVE_CREATED [44119 / 0xAC57] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
