import argparse
from datetime import datetime, timedelta, timezone
from pprint import pprint

from radar import Radar
from servicos import Formatador


HORAS_CONSULTA_UTC = (0, 5, 10, 15, 20, 23)


def main(
    agora: datetime | None = None,
    mes_anterior: bool = False,
) -> None:
    """Reconsulta o mês atual até agora ou o mês anterior completo."""
    agora = (agora or datetime.now(timezone.utc)).astimezone(timezone.utc)
    if mes_anterior:
        ultimo_dia_mes = datetime(
            agora.year,
            agora.month,
            1,
            tzinfo=timezone.utc,
        ) - timedelta(days=1)
        ano_consulta = ultimo_dia_mes.year
        mes_consulta = ultimo_dia_mes.month
        ultimo_dia_consulta = ultimo_dia_mes.day
    else:
        ano_consulta = agora.year
        mes_consulta = agora.month
        ultimo_dia_consulta = agora.day

    frames_por_radar: dict[str, list[str]] = {}

    for dia in range(1, ultimo_dia_consulta + 1):
        consultas_do_dia = 0
        for hora in HORAS_CONSULTA_UTC:
            data_hora = datetime(
                ano_consulta,
                mes_consulta,
                dia,
                hora,
                tzinfo=timezone.utc,
            )
            if not mes_anterior and data_hora > agora:
                continue

            consulta = Radar.API(
                data_hora,
                anima=9 if hora == 23 else 15 if hora else None,
            )
            Formatador.atualizar_dicionario(frames_por_radar, consulta.frames)
            consultas_do_dia += 1

        print(f"Dia {dia:02d}: {consultas_do_dia} consultas concluídas.")

    if not frames_por_radar:
        raise RuntimeError("A consulta do mês não retornou frames para salvar.")

    indisponibilidades = Formatador.analisar_indisponibilidades(
        frames_por_radar
    )
    print("Indisponibilidades identificadas:")
    pprint(indisponibilidades)

    arquivos = Formatador.salvar_disponibilidades_json(frames_por_radar)
    mes_consultado = f"{ano_consulta:04d}-{mes_consulta:02d}"
    arquivos_mes = [
        arquivo for arquivo in arquivos if arquivo.stem == mes_consultado
    ]
    if not arquivos_mes:
        raise RuntimeError(
            f"A consulta não atualizou o arquivo banco/{mes_consultado}.json."
        )

    print("Arquivo mensal atualizado:")
    pprint([str(arquivo) for arquivo in arquivos_mes])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--mes-anterior",
        action="store_true",
        help="Reconsulta todos os dias do mês anterior completo.",
    )
    argumentos = parser.parse_args()
    main(mes_anterior=argumentos.mes_anterior)
