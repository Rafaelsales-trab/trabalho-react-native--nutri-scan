import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

// Base de referência de calorias (kcal) por porção média para auxiliar na estimativa do prato
const ITENS_PRATO_REFERENCIA = [
  { id: 'arroz', nome: 'Arroz branco (1 escumadeira)', kcal: 130 },
  { id: 'feijao', nome: 'Feijão carioca (1 concha)', kcal: 80 },
  { id: 'frango', nome: 'Frango grelhado (1 filé médio)', kcal: 165 },
  { id: 'carne', nome: 'Carne bovina (100g)', kcal: 220 },
  { id: 'salada', nome: 'Salada verde / legumes', kcal: 45 },
  { id: 'batata', nome: 'Batata / purê (1 porção)', kcal: 140 },
];

// ==========================================
// TELA 1: LOGIN E SENHA
// ==========================================
function LoginScreen({ onLoginSucesso }) {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [erroLogin, setErroLogin] = useState('');

  const handleEntrar = () => {
    setErroLogin('');

    if (!usuario.trim() || !senha.trim()) {
      setErroLogin('Preencha o login e a senha para continuar.');
      return;
    }

    if (senha.trim().length < 4) {
      setErroLogin('A senha deve ter pelo menos 4 caracteres.');
      return;
    }

    onLoginSucesso(usuario.trim());
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.loginBox}>
        <Text style={styles.badge}>NUTRI SCAN</Text>
        <Text style={styles.titulo}>Acesso ao App</Text>
        <Text style={styles.subtitulo}>
          Entre com seu login e senha para fotografar o prato e estimar as calorias.
        </Text>

        {erroLogin ? (
          <View style={styles.erroBox}>
            <Text style={styles.erroTexto}>{erroLogin}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Login (e-mail ou usuário)</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: aluno@email.com"
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          value={usuario}
          onChangeText={setUsuario}
        />

        <Text style={styles.label}>Senha</Text>
        <TextInput
          style={styles.input}
          placeholder="Digite sua senha"
          placeholderTextColor="#94A3B8"
          secureTextEntry
          value={senha}
          onChangeText={setSenha}
        />

        <TouchableOpacity style={styles.botaoPrimario} onPress={handleEntrar}>
          <Text style={styles.botaoPrimarioTexto}>Entrar</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ==========================================
// TELA 2: CÂMERA E CÁLCULO DE CALORIAS
// ==========================================
function CameraCaloriasScreen({ usuarioLogado, onSair }) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);

  const [facing, setFacing] = useState('back');
  const [fotoUri, setFotoUri] = useState(null);
  const [tirandoFoto, setTirandoFoto] = useState(false);
  const [caloriasEstimadas, setCaloriasEstimadas] = useState(null);
  const [itensSelecionados, setItensSelecionados] = useState(['arroz', 'feijao', 'frango', 'salada']);

  const alternarItem = (id) => {
    setItensSelecionados((prev) => {
      const atualizado = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];

      if (fotoUri) {
        calcularCalorias(atualizado);
      }
      return atualizado;
    });
  };

  const calcularCalorias = (idsAtivos = itensSelecionados) => {
    const somaBase = ITENS_PRATO_REFERENCIA
      .filter((item) => idsAtivos.includes(item.id))
      .reduce((acc, item) => acc + item.kcal, 0);

    // Se nenhum item estiver marcado, usa uma estimativa padrão de prato misto
    const total = somaBase > 0 ? somaBase : 420;
    setCaloriasEstimadas(total);
  };

  const tirarFotoPrato = async () => {
    if (!cameraRef.current || tirandoFoto) return;

    setTirandoFoto(true);
    try {
      const foto = await cameraRef.current.takePictureAsync({
        quality: 0.7,
      });

      if (foto?.uri) {
        setFotoUri(foto.uri);
        calcularCalorias(itensSelecionados);
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível capturar a foto no momento.');
    } finally {
      setTirandoFoto(false);
    }
  };

  const novaFoto = () => {
    setFotoUri(null);
    setCaloriasEstimadas(null);
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centro}>
          <Text style={styles.textoSecundario}>Verificando permissão da câmera...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Tratamento obrigatório caso a permissão da câmera seja negada
  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loginBox}>
          <Text style={styles.titulo}>Permissão de Câmera Necessária</Text>
          <Text style={styles.subtitulo}>
            {permission.canAskAgain === false
              ? 'A permissão da câmera foi negada. Habilite o acesso à câmera nas configurações do aparelho para tirar a foto do prato.'
              : 'Precisamos do acesso à câmera para fotografar o prato e estimar as calorias.'}
          </Text>

          <TouchableOpacity style={styles.botaoPrimario} onPress={requestPermission}>
            <Text style={styles.botaoPrimarioTexto}>Permitir Câmera</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.botaoSecundario} onPress={onSair}>
            <Text style={styles.botaoSecundarioTexto}>Voltar para Login</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <View>
          <Text style={styles.topBarTitulo}>Calorias do Prato</Text>
          <Text style={styles.topBarSub}>Usuário: {usuarioLogado}</Text>
        </View>
        <TouchableOpacity style={styles.btnSair} onPress={onSair}>
          <Text style={styles.btnSairTexto}>Sair</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {!fotoUri ? (
          <View style={styles.cameraWrapper}>
            <CameraView ref={cameraRef} style={styles.camera} facing={facing} />
            <View style={styles.cameraControles}>
              <TouchableOpacity
                style={styles.btnVirar}
                onPress={() => setFacing((prev) => (prev === 'back' ? 'front' : 'back'))}
              >
                <Text style={styles.btnVirarTexto}>Virar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnCapturar}
                onPress={tirarFotoPrato}
                disabled={tirandoFoto}
              >
                <Text style={styles.btnCapturarTexto}>
                  {tirandoFoto ? 'Capturando...' : 'Tirar Foto do Prato'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.cardResultado}>
            <Image source={{ uri: fotoUri }} style={styles.fotoPreview} />

            <View style={styles.caloriasBox}>
              <Text style={styles.caloriasLabel}>CALORIAS ESTIMADAS NO PRATO</Text>
              <Text style={styles.caloriasValor}>~ {caloriasEstimadas} kcal</Text>
              <Text style={styles.avisoEstimativa}>
                Estimativa aproximada com base nos componentes selecionados do prato.
              </Text>
            </View>

            <TouchableOpacity style={styles.botaoPrimario} onPress={novaFoto}>
              <Text style={styles.botaoPrimarioTexto}>Tirar Outra Foto</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.cardIngredientes}>
          <Text style={styles.secaoTitulo}>Itens visíveis no prato (ajusta o cálculo)</Text>
          {ITENS_PRATO_REFERENCIA.map((item) => {
            const ativo = itensSelecionados.includes(item.id);
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.itemLinha, ativo && styles.itemLinhaAtivo]}
                onPress={() => alternarItem(item.id)}
              >
                <Text style={[styles.itemNome, ativo && styles.itemNomeAtivo]}>
                  {ativo ? '✓ ' : '+ '}
                  {item.nome}
                </Text>
                <Text style={styles.itemKcal}>{item.kcal} kcal</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ==========================================
// COMPONENTE PRINCIPAL (2 TELAS)
// ==========================================
export default function App() {
  const [tela, setTela] = useState('login'); // 'login' | 'camera'
  const [usuarioLogado, setUsuarioLogado] = useState('');

  const handleLoginSucesso = (nomeUsuario) => {
    setUsuarioLogado(nomeUsuario);
    setTela('camera');
  };

  const handleSair = () => {
    setTela('login');
  };

  if (tela === 'camera') {
    return (
      <CameraCaloriasScreen
        usuarioLogado={usuarioLogado}
        onSair={handleSair}
      />
    );
  }

  return <LoginScreen onLoginSucesso={handleLoginSucesso} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  centro: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loginBox: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#DCFCE7',
    color: '#166534',
    fontWeight: '700',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 12,
  },
  titulo: {
    fontSize: 26,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  subtitulo: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#0F172A',
    marginBottom: 16,
  },
  erroBox: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  erroTexto: {
    color: '#991B1B',
    fontSize: 13,
    fontWeight: '600',
  },
  botaoPrimario: {
    backgroundColor: '#16A34A',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  botaoPrimarioTexto: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  botaoSecundario: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  botaoSecundarioTexto: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '600',
  },
  topBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarTitulo: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  topBarSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  btnSair: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  btnSairTexto: {
    color: '#334155',
    fontWeight: '600',
    fontSize: 13,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  cameraWrapper: {
    backgroundColor: '#0F172A',
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 16,
  },
  camera: {
    width: '100%',
    height: 300,
  },
  cameraControles: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#0F172A',
    gap: 10,
  },
  btnVirar: {
    backgroundColor: '#334155',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  btnVirarTexto: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  btnCapturar: {
    flex: 1,
    backgroundColor: '#16A34A',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnCapturarTexto: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  cardResultado: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  fotoPreview: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    marginBottom: 14,
    backgroundColor: '#E2E8F0',
  },
  caloriasBox: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
  },
  caloriasLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
    letterSpacing: 0.6,
  },
  caloriasValor: {
    fontSize: 28,
    fontWeight: '800',
    color: '#14532D',
    marginTop: 4,
  },
  avisoEstimativa: {
    fontSize: 12,
    color: '#166534',
    marginTop: 6,
    lineHeight: 17,
  },
  cardIngredientes: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  secaoTitulo: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 10,
  },
  itemLinha: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    marginBottom: 8,
  },
  itemLinhaAtivo: {
    backgroundColor: '#DCFCE7',
  },
  itemNome: {
    fontSize: 13,
    color: '#334155',
    flex: 1,
    marginRight: 8,
  },
  itemNomeAtivo: {
    color: '#14532D',
    fontWeight: '600',
  },
  itemKcal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  textoSecundario: {
    fontSize: 14,
    color: '#475569',
  },
});